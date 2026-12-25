// SEO Machine media library: one private, Dropbox-style place for the images, video and files
// every SEO Machine site uses. Runs as the Cloudflare Worker "seo-machine-media".
//
// Storage: the R2 bucket bound as BUCKET (seo-machine-media). Top folders:
//   <domain>/   one per site, e.g. gohappyclub.com/, bannergoods.com/
//   shared/     anything every site can use
//   _private/   never served to the public, only visible in the library
//
// Public files (what the sites link to):
//   https://<worker host>/f/<folder>/<path>        any file outside _private/
//   https://media.<domain>/<path>                  that site's folder, then shared/ (custom domain, optional)
//
// The library (upload, browse, rename, move, delete): https://<worker host>/
// Sign-in: Cloudflare Access (email one-time code) sits in front of the library. The Worker
// checks the Access token itself, using the variables ACCESS_TEAM_DOMAIN (e.g.
// "danecjensen.cloudflareaccess.com") and ACCESS_AUD (the Access application's audience tag).
// ACCESS_EMAILS, if set, is a comma list of the only emails allowed in.
// Fallback: the password in the Worker secret ADMIN_PASSWORD, if Dane ever sets one.
// With neither configured, the library stays locked. Public /f/ links never need sign-in.

const SESSION_DAYS = 30;
const PRIVATE = "_private/";

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (err) {
      return json({ error: String(err && err.message || err) }, 500);
    }
  },
};

export async function handle(request, env) {
  const url = new URL(request.url);
  const path = decodeURIComponent(url.pathname);
  const host = url.hostname.toLowerCase();

  // A site's own media domain: media.gohappyclub.com/hero.jpg -> gohappyclub.com/hero.jpg, then shared/hero.jpg
  if (host.startsWith("media.") && !path.startsWith("/api/")) {
    const site = host.slice("media.".length);
    const rest = path.replace(/^\/+/, "");
    if (!rest) return new Response("Not found", { status: 404 });
    return serve(env, [`${site}/${rest}`, `shared/${rest}`], request);
  }

  if (path.startsWith("/f/")) {
    const key = path.slice(3);
    return serve(env, [key], request);
  }

  if (path === "/robots.txt") return new Response("User-agent: *\nDisallow: /\nAllow: /f/\n", { headers: { "content-type": "text/plain" } });

  if (path === "/api/login" && request.method === "POST") return login(request, env);
  if (path === "/api/logout" && request.method === "POST") return json({ access: Boolean(accessToken(request)) }, 200, { "set-cookie": cookie("", 0) });

  const authed = await isAuthed(request, env);
  if (path.startsWith("/api/")) {
    if (!authed) return json({ error: "Sign in first." }, 401);
    return api(request, env, url, path);
  }
  if (path === "/" || path === "/index.html") {
    return new Response(authed ? APP : LOGIN(Boolean(env.ADMIN_PASSWORD)), {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "x-frame-options": "DENY" },
    });
  }
  return new Response("Not found", { status: 404 });
}

// ---------- public files ----------

async function serve(env, keys, request) {
  for (const key of keys) {
    if (!validKey(key) || key.startsWith(PRIVATE) || key.endsWith("/")) continue;
    const range = request.headers.get("range");
    const obj = await env.BUCKET.get(key, range ? { range: request.headers } : undefined);
    if (!obj) continue;
    const headers = new Headers();
    obj.writeHttpMetadata?.(headers);
    if (!headers.get("content-type")) headers.set("content-type", typeOf(key));
    headers.set("etag", obj.httpEtag || obj.etag || "");
    headers.set("cache-control", "public, max-age=86400, stale-while-revalidate=604800");
    headers.set("access-control-allow-origin", "*");
    headers.set("x-content-type-options", "nosniff");
    if (typeOf(key) === "image/svg+xml") headers.set("content-security-policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:");
    return new Response(request.method === "HEAD" ? null : obj.body, { status: range && obj.range ? 206 : 200, headers });
  }
  return new Response("Not found", { status: 404 });
}

// ---------- library API ----------

async function api(request, env, url, path) {
  const m = request.method;
  if (path === "/api/list" && m === "GET") {
    const prefix = folderKey(url.searchParams.get("prefix") || "");
    const folders = new Set();
    const files = [];
    let cursor;
    do {
      const r = await env.BUCKET.list({ prefix, delimiter: "/", cursor, include: ["httpMetadata"] });
      (r.delimitedPrefixes || []).forEach((p) => folders.add(p));
      for (const o of r.objects || []) {
        if (o.key === prefix || o.key.endsWith("/.keep")) continue;
        files.push({ key: o.key, size: o.size, uploaded: o.uploaded, type: o.httpMetadata?.contentType || typeOf(o.key) });
      }
      cursor = r.truncated ? r.cursor : undefined;
    } while (cursor);
    return json({ prefix, folders: [...folders].sort(), files });
  }
  if (path === "/api/raw" && (m === "GET" || m === "HEAD")) {
    const key = url.searchParams.get("key") || "";
    const obj = validKey(key) ? await env.BUCKET.get(key) : null;
    if (!obj) return new Response("Not found", { status: 404 });
    const headers = new Headers({ "content-type": obj.httpMetadata?.contentType || typeOf(key), "cache-control": "private, max-age=300", "x-content-type-options": "nosniff" });
    if (typeOf(key) === "image/svg+xml") headers.set("content-security-policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:");
    if (url.searchParams.get("dl")) headers.set("content-disposition", `attachment; filename="${key.split("/").pop().replace(/"/g, "")}"`);
    return new Response(m === "HEAD" ? null : obj.body, { headers });
  }
  if (path === "/api/search" && m === "GET") {
    const q = (url.searchParams.get("q") || "").toLowerCase().trim();
    const results = [];
    let cursor;
    if (q) do {
      const r = await env.BUCKET.list({ cursor, include: ["httpMetadata"] });
      for (const o of r.objects || []) {
        if (o.key.endsWith("/.keep")) continue;
        if (o.key.toLowerCase().includes(q)) results.push({ key: o.key, size: o.size, uploaded: o.uploaded, type: o.httpMetadata?.contentType || typeOf(o.key) });
      }
      cursor = r.truncated && results.length < 500 ? r.cursor : undefined;
    } while (cursor);
    return json({ files: results });
  }
  if (path === "/api/file" && m === "PUT") {
    const key = url.searchParams.get("key") || "";
    if (!validKey(key) || key.endsWith("/")) return json({ error: "That file name won't work." }, 400);
    const type = request.headers.get("content-type") || typeOf(key);
    await env.BUCKET.put(key, request.body, { httpMetadata: { contentType: type } });
    return json({ ok: true, key });
  }
  if (path === "/api/file" && m === "DELETE") {
    const keys = await readKeys(request, url);
    for (const key of keys) {
      if (!validKey(key)) continue;
      if (key.endsWith("/")) await deletePrefix(env, key);
      else await env.BUCKET.delete(key);
    }
    return json({ ok: true });
  }
  if (path === "/api/folder" && m === "POST") {
    const { key } = await request.json();
    const k = folderKey(key);
    if (!validKey(k) || !k) return json({ error: "That folder name won't work." }, 400);
    await env.BUCKET.put(k + ".keep", "", { httpMetadata: { contentType: "text/plain" } });
    return json({ ok: true, key: k });
  }
  if (path === "/api/move" && m === "POST") {
    const { from, to } = await request.json();
    if (!validKey(from) || !validKey(to) || from === to) return json({ error: "That move won't work." }, 400);
    if (from.endsWith("/")) {
      const dest = folderKey(to);
      let cursor;
      do {
        const r = await env.BUCKET.list({ prefix: from, cursor });
        for (const o of r.objects || []) await moveOne(env, o.key, dest + o.key.slice(from.length));
        cursor = r.truncated ? r.cursor : undefined;
      } while (cursor);
    } else {
      if (await env.BUCKET.head(to)) return json({ error: "A file with that name is already there." }, 409);
      await moveOne(env, from, to);
    }
    return json({ ok: true });
  }
  return json({ error: "Unknown request." }, 404);
}

async function moveOne(env, from, to) {
  const obj = await env.BUCKET.get(from);
  if (!obj) return;
  await env.BUCKET.put(to, obj.body, { httpMetadata: obj.httpMetadata });
  await env.BUCKET.delete(from);
}

async function deletePrefix(env, prefix) {
  let cursor;
  do {
    const r = await env.BUCKET.list({ prefix, cursor });
    const keys = (r.objects || []).map((o) => o.key);
    if (keys.length) await env.BUCKET.delete(keys);
    cursor = r.truncated ? r.cursor : undefined;
  } while (cursor);
}

async function readKeys(request, url) {
  const one = url.searchParams.get("key");
  if (one) return [one];
  try { const b = await request.json(); return Array.isArray(b.keys) ? b.keys : []; } catch { return []; }
}

// ---------- sign-in ----------

async function login(request, env) {
  if (!env.ADMIN_PASSWORD) return json({ error: "The library's password hasn't been set yet." }, 503);
  let password = "";
  try { ({ password = "" } = await request.json()); } catch {}
  const ok = await safeEqual(await sha256(password), await sha256(env.ADMIN_PASSWORD));
  if (!ok) return json({ error: "That password isn't right." }, 401);
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const token = `${exp}.${await hmac(String(exp), env.ADMIN_PASSWORD)}`;
  return json({ ok: true }, 200, { "set-cookie": cookie(token, SESSION_DAYS * 86400) });
}

async function isAuthed(request, env) {
  if (await accessUser(request, env)) return true;
  if (!env.ADMIN_PASSWORD) return false;
  const raw = (request.headers.get("cookie") || "").split(/;\s*/).find((c) => c.startsWith("sm_media="));
  if (!raw) return false;
  const [exp, sig] = raw.slice("sm_media=".length).split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(exp, env.ADMIN_PASSWORD));
}

// ---------- Cloudflare Access ----------

let jwksCache = { at: 0, team: "", keys: [] };

export function accessToken(request) {
  const header = request.headers.get("cf-access-jwt-assertion");
  if (header) return header;
  const raw = (request.headers.get("cookie") || "").split(/;\s*/).find((c) => c.startsWith("CF_Authorization="));
  return raw ? raw.slice("CF_Authorization=".length) : "";
}

function b64urlBytes(s) {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

async function accessKeys(env, fetcher) {
  const team = String(env.ACCESS_TEAM_DOMAIN).replace(/^https?:\/\//, "").replace(/\/+$/, "");
  if (jwksCache.team === team && Date.now() - jwksCache.at < 3600_000 && jwksCache.keys.length) return jwksCache.keys;
  const r = await (fetcher || fetch)(`https://${team}/cdn-cgi/access/certs`);
  if (!r.ok) return [];
  const j = await r.json();
  jwksCache = { at: Date.now(), team, keys: j.keys || [] };
  return jwksCache.keys;
}

// Returns the signed-in email when the request carries a valid Access token for this app, else "".
export async function accessUser(request, env, fetcher) {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return "";
  const token = accessToken(request);
  const parts = token.split(".");
  if (parts.length !== 3) return "";
  try {
    const head = JSON.parse(new TextDecoder().decode(b64urlBytes(parts[0])));
    const claims = JSON.parse(new TextDecoder().decode(b64urlBytes(parts[1])));
    if (head.alg !== "RS256") return "";
    const team = String(env.ACCESS_TEAM_DOMAIN).replace(/^https?:\/\//, "").replace(/\/+$/, "");
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!aud.includes(env.ACCESS_AUD)) return "";
    if (claims.iss !== `https://${team}`) return "";
    const now = Math.floor(Date.now() / 1000);
    if (!claims.exp || claims.exp < now || (claims.nbf && claims.nbf > now + 60)) return "";
    const email = String(claims.email || "").toLowerCase();
    if (!email) return "";
    if (env.ACCESS_EMAILS) {
      const allowed = String(env.ACCESS_EMAILS).toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
      if (!allowed.includes(email)) return "";
    }
    const jwk = (await accessKeys(env, fetcher)).find((k) => k.kid === head.kid);
    if (!jwk) return "";
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
    return ok ? email : "";
  } catch {
    return "";
  }
}

export function resetAccessCache() {
  jwksCache = { at: 0, team: "", keys: [] };
}

function cookie(value, maxAge) {
  return `sm_media=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

async function hmac(msg, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// ---------- helpers ----------

export function validKey(k) {
  return typeof k === "string" && k.length > 0 && k.length <= 900 && !k.startsWith("/") && !k.split("/").some((p) => p === ".." || p === ".") && !/[\u0000-\u001f\\]/.test(k);
}
function folderKey(k) {
  k = String(k || "").replace(/^\/+/, "");
  return k && !k.endsWith("/") ? k + "/" : k;
}
function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...extra } });
}
const TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", avif: "image/avif", svg: "image/svg+xml", ico: "image/x-icon", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", pdf: "application/pdf", txt: "text/plain", csv: "text/csv", json: "application/json", zip: "application/zip", woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", otf: "font/otf", ai: "application/postscript", eps: "application/postscript", psd: "image/vnd.adobe.photoshop" };
export function typeOf(key) {
  const ext = key.split(".").pop().toLowerCase();
  return TYPES[ext] || "application/octet-stream";
}

// ---------- pages ----------

const LOGIN = (ready) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Media library</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f5f2;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#1e1919}
.card{background:#fff;padding:2.25rem;border-radius:14px;box-shadow:0 1px 3px rgba(0,0,0,.08),0 8px 30px rgba(0,0,0,.06);width:min(380px,92vw)}
.logo{width:40px;height:40px;border-radius:10px;background:#0061fe;display:grid;place-items:center;color:#fff;font-weight:800;margin-bottom:1rem}
h1{font-size:1.35rem;margin:0 0 .25rem}p{margin:0 0 1.25rem;color:#5c5656}
input{width:100%;padding:.75rem .85rem;border:1px solid #d6d1cd;border-radius:8px;font:inherit}input:focus{outline:2px solid #0061fe;border-color:transparent}
button{margin-top:.9rem;width:100%;padding:.75rem;border:0;border-radius:8px;background:#0061fe;color:#fff;font:600 15px/1 inherit;cursor:pointer}button:hover{background:#0057e5}
.err{color:#c4221f;margin-top:.75rem;min-height:1.3em;font-size:.9rem}
</style></head><body><form class="card" id="f"><div class="logo">SM</div><h1>Media library</h1>
${ready ? `<p>Images, video and files for every SEO Machine site.</p><label for="pw" style="font-weight:600;font-size:.9rem">Password</label><input id="pw" type="password" autocomplete="current-password" autofocus required><button>Open library</button><div class="err" id="e" role="alert"></div>` : `<p>The library is locked. It opens with email sign-in once Cloudflare Access is set up in front of it.</p>`}
</form><script>
var f=document.getElementById('f'),e=document.getElementById('e');
f.addEventListener('submit',async function(ev){ev.preventDefault();e.textContent='';var r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:document.getElementById('pw').value})});if(r.ok)location.reload();else{var j=await r.json().catch(function(){return{}});e.textContent=j.error||'Something went wrong.';}});
</script></body></html>`;

const APP = String.raw`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Media library</title>
<style>
*{box-sizing:border-box}
:root{--blue:#0061fe;--ink:#1e1919;--muted:#736c64;--line:#e8e4e0;--hover:#f5f3f1;--sel:#e9f1ff;--side:#f7f5f2}
html,body{height:100%}body{margin:0;font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--ink);display:grid;grid-template-columns:240px 1fr;grid-template-rows:56px 1fr;grid-template-areas:"side top" "side main"}
button{font:inherit;cursor:pointer}
.side{grid-area:side;background:var(--side);border-right:1px solid var(--line);padding:14px 10px;overflow:auto}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15px;padding:4px 10px 16px}.brand i{width:28px;height:28px;border-radius:7px;background:var(--blue);display:grid;place-items:center;color:#fff;font-style:normal;font-size:12px;font-weight:800}
.nav{list-style:none;margin:0;padding:0}.nav li button{width:100%;text-align:left;border:0;background:none;padding:7px 10px;border-radius:7px;display:flex;align-items:center;gap:9px;color:var(--ink)}
.nav li button:hover{background:#ece8e4}.nav li button.on{background:#e2ddd8;font-weight:600}
.navh{font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;padding:14px 10px 6px}
.top{grid-area:top;display:flex;align-items:center;gap:12px;padding:0 20px;border-bottom:1px solid var(--line)}
.search{flex:1;max-width:560px;position:relative}.search input{width:100%;padding:9px 12px 9px 36px;border:1px solid var(--line);border-radius:8px;background:var(--side);font:inherit}.search input:focus{outline:2px solid var(--blue);background:#fff;border-color:transparent}
.search svg{position:absolute;left:11px;top:50%;transform:translateY(-50%);opacity:.55}
.signout{margin-left:auto;border:0;background:none;color:var(--muted)}
.main{grid-area:main;overflow:auto;padding:18px 24px 120px;position:relative}
.bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.crumbs{font-size:20px;font-weight:600;display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-right:auto}.crumbs button{border:0;background:none;padding:2px 6px;border-radius:6px;font-size:20px;font-weight:600;color:var(--muted)}.crumbs button:hover{background:var(--hover);color:var(--ink)}.crumbs button:last-child{color:var(--ink)}.crumbs span{color:#b9b2ab}
.btn{border:1px solid var(--line);background:#fff;padding:8px 14px;border-radius:8px;font-weight:600;display:inline-flex;align-items:center;gap:7px}.btn:hover{background:var(--hover)}
.btn.primary{background:var(--blue);border-color:var(--blue);color:#fff}.btn.primary:hover{background:#0057e5}
.btn.danger{color:#c4221f}
.seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.seg button{border:0;background:#fff;padding:7px 10px}.seg button.on{background:var(--hover)}
.selbar{display:none;align-items:center;gap:10px;background:var(--sel);border-radius:8px;padding:8px 12px;margin-bottom:12px}.selbar.show{display:flex}
table{width:100%;border-collapse:collapse}th{text-align:left;font-size:12px;color:var(--muted);font-weight:600;padding:8px 10px;border-bottom:1px solid var(--line);user-select:none}
td{padding:7px 10px;border-bottom:1px solid var(--line);vertical-align:middle}
tr.row:hover{background:var(--hover)}tr.row.sel{background:var(--sel)}
.name{display:flex;align-items:center;gap:12px;min-width:0}.name b{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.thumb{width:36px;height:36px;border-radius:6px;flex:none;display:grid;place-items:center;background:#f1eeeb;overflow:hidden}.thumb img{width:100%;height:100%;object-fit:cover}
.acts{display:flex;gap:2px;justify-content:flex-end;opacity:0}tr.row:hover .acts,tr.row.sel .acts{opacity:1}
.ib{border:0;background:none;padding:6px;border-radius:6px;color:var(--muted)}.ib:hover{background:#e6e1dc;color:var(--ink)}
.muted{color:var(--muted)}.chk{width:16px;height:16px;accent-color:var(--blue)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px}
.tile{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#fff;position:relative;cursor:default}.tile:hover{box-shadow:0 2px 10px rgba(0,0,0,.08)}.tile.sel{outline:2px solid var(--blue)}
.tile .pv{aspect-ratio:4/3;background:#f1eeeb;display:grid;place-items:center}.tile .pv img{width:100%;height:100%;object-fit:cover}
.tile .cap{padding:8px 10px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tile .chk{position:absolute;top:8px;left:8px}
.empty{text-align:center;padding:70px 20px;color:var(--muted);border:2px dashed var(--line);border-radius:14px}.empty h2{color:var(--ink);font-size:18px;margin:12px 0 6px}
.drop{position:fixed;inset:0;background:rgba(0,97,254,.08);border:3px dashed var(--blue);display:none;place-items:center;z-index:30;pointer-events:none}.drop.show{display:grid}.drop div{background:var(--blue);color:#fff;padding:14px 22px;border-radius:12px;font-weight:600;font-size:16px}
.ups{position:fixed;right:20px;bottom:20px;width:340px;background:#fff;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.18);display:none;z-index:40;overflow:hidden}.ups.show{display:block}
.ups h3{margin:0;font-size:14px;padding:12px 14px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between}.ups ul{list-style:none;margin:0;padding:6px 0;max-height:240px;overflow:auto}.ups li{padding:6px 14px;font-size:13px}
.ups .pb{height:4px;background:#eee;border-radius:2px;margin-top:4px;overflow:hidden}.ups .pb i{display:block;height:100%;background:var(--blue);width:0}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1e1919;color:#fff;padding:10px 16px;border-radius:8px;display:none;z-index:50}.toast.show{display:block}
.modal{position:fixed;inset:0;background:rgba(20,16,14,.6);display:none;place-items:center;z-index:60}.modal.show{display:grid}
.mbox{background:#fff;border-radius:14px;width:min(960px,94vw);max-height:92vh;display:flex;flex-direction:column;overflow:hidden}
.mhead{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line)}.mhead b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mbody{flex:1;overflow:auto;display:grid;place-items:center;background:#f7f5f2;min-height:300px}.mbody img,.mbody video{max-width:100%;max-height:72vh}.mbody iframe{width:100%;height:72vh;border:0}
.mfoot{padding:12px 16px;border-top:1px solid var(--line);display:flex;gap:10px;align-items:center}.mfoot input{flex:1;padding:8px 10px;border:1px solid var(--line);border-radius:8px;font:13px monospace;background:var(--side)}
.dlg{background:#fff;border-radius:14px;padding:22px;width:min(420px,92vw)}.dlg h2{margin:0 0 12px;font-size:18px}.dlg input{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:8px;font:inherit}.dlg .row2{display:flex;justify-content:flex-end;gap:10px;margin-top:16px}
.menu{position:fixed;background:#fff;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.18);padding:6px;display:none;z-index:45;min-width:180px}.menu.show{display:block}.menu button{display:block;width:100%;text-align:left;border:0;background:none;padding:8px 12px;border-radius:6px}.menu button:hover{background:var(--hover)}
@media (max-width:760px){body{grid-template-columns:1fr;grid-template-areas:"top" "main"}.side{display:none}.col-size,.col-date{display:none}.acts{opacity:1}}
</style></head><body>
<aside class="side"><div class="brand"><i>SM</i>Media library</div><ul class="nav" id="nav"></ul></aside>
<header class="top"><div class="search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" type="search" placeholder="Search all files" aria-label="Search all files"></div><button class="signout" id="out">Sign out</button></header>
<main class="main" id="main">
<div class="bar"><nav class="crumbs" id="crumbs" aria-label="Folder"></nav>
<button class="btn primary" id="up"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 16V4m0 0-5 5m5-5 5 5M4 20h16"/></svg>Upload</button>
<button class="btn" id="nf">New folder</button>
<div class="seg"><button id="vl" class="on" title="List view" aria-label="List view">☰</button><button id="vg" title="Grid view" aria-label="Grid view">▦</button></div></div>
<div class="selbar" id="selbar"><b id="selcount"></b><button class="btn" id="sdl">Download</button><button class="btn" id="smv">Move</button><button class="btn danger" id="sdel">Delete</button><button class="btn" id="sclr" style="margin-left:auto">Clear</button></div>
<div id="list"></div>
</main>
<input type="file" id="file" multiple hidden>
<div class="drop" id="drop"><div>Drop files to upload them to <span id="dropto"></span></div></div>
<div class="ups" id="ups"><h3><span id="uptitle">Uploading</span><button class="ib" id="upx" aria-label="Close">✕</button></h3><ul id="uplist"></ul></div>
<div class="toast" id="toast" role="status"></div>
<div class="menu" id="menu"></div>
<div class="modal" id="pv"><div class="mbox"><div class="mhead"><b id="pvname"></b><a class="btn" id="pvdl" download>Download</a><button class="ib" id="pvx" aria-label="Close">✕</button></div><div class="mbody" id="pvbody"></div><div class="mfoot"><input id="pvurl" readonly aria-label="Link to this file"><button class="btn primary" id="pvcopy">Copy link</button></div></div></div>
<div class="modal" id="dlgwrap"><form class="dlg" id="dlg"><h2 id="dlgt"></h2><input id="dlgi" required><div class="row2"><button type="button" class="btn" id="dlgc">Cancel</button><button class="btn primary" id="dlgok">Save</button></div></form></div>
<script>
(function(){
var $=function(id){return document.getElementById(id)};
var state={prefix:'',folders:[],files:[],view:localStorage.getItem('sm-view')||'list',sel:new Set(),search:''};
var ORIGIN=location.origin;
function enc(k){return k.split('/').map(encodeURIComponent).join('/')}
function pub(k){
  var top=k.split('/')[0];
  if(top==='_private')return '';
  return ORIGIN+'/f/'+enc(k);
}
function base(k){var p=k.replace(/\/$/,'').split('/');return p[p.length-1]}
function size(n){if(n<1024)return n+' B';var u=['KB','MB','GB'],i=-1;do{n/=1024;i++}while(n>=1024&&i<2);return n.toFixed(n<10?1:0)+' '+u[i]}
function when(d){var t=new Date(d);var diff=(Date.now()-t)/1000;if(diff<60)return 'Just now';if(diff<3600)return Math.floor(diff/60)+' min ago';if(diff<86400)return Math.floor(diff/3600)+' hr ago';return t.toLocaleDateString(undefined,{month:'short',day:'numeric',year:t.getFullYear()===new Date().getFullYear()?undefined:'numeric'})}
function isImg(t){return /^image\/(png|jpe?g|gif|webp|avif|svg\+xml)/.test(t)}
function icon(t,folder){
  var c=folder?'#6ea2ff':/^image/.test(t)?'#7cc47f':/^video/.test(t)?'#e98c5e':/^audio/.test(t)?'#b48be6':/pdf/.test(t)?'#e66':'#a59c94';
  return folder?'<svg width="26" height="22" viewBox="0 0 26 22"><path d="M2 4a2 2 0 0 1 2-2h6l2.5 3H22a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill="'+c+'"/></svg>':'<svg width="20" height="24" viewBox="0 0 20 24"><path d="M2 2h10l6 6v14H2z" fill="'+c+'" opacity=".9"/><path d="M12 2v6h6" fill="#fff" opacity=".5"/></svg>';
}
function toast(m){var t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('show')},2600)}
async function call(url,opt){var r=await fetch(url,opt);if(r.status===401){location.reload();throw new Error('Signed out')}var j=await r.json().catch(function(){return{}});if(!r.ok)throw new Error(j.error||'Something went wrong.');return j}
async function load(prefix){
  state.prefix=prefix;state.sel.clear();state.search='';$('q').value='';
  history.replaceState(null,'','#/'+prefix);
  var j=await call('/api/list?prefix='+encodeURIComponent(prefix));
  if(prefix&&!roots.length){try{roots=(await call('/api/list?prefix=')).folders}catch(e){}}
  state.folders=j.folders;state.files=j.files.sort(function(a,b){return a.key.localeCompare(b.key)});
  if(!prefix)roots=j.folders;
  render();
}
var roots=[];
function nav(){
  var html='<li><button data-go="" class="'+(state.prefix===''?'on':'')+'">'+icon('',true)+'All files</button></li><li class="navh">Sites</li>';
  roots.filter(function(r){return r!=='shared/'&&r!=='_private/'}).forEach(function(r){html+='<li><button data-go="'+r+'" class="'+(state.prefix.indexOf(r)===0?'on':'')+'">'+icon('',true)+base(r)+'</button></li>'});
  html+='<li class="navh">Everywhere</li>';
  ['shared/','_private/'].forEach(function(r){html+='<li><button data-go="'+r+'" class="'+(state.prefix.indexOf(r)===0?'on':'')+'">'+icon('',true)+(r==='shared/'?'Shared with all sites':'Private')+'</button></li>'});
  $('nav').innerHTML=html;
}
function crumbs(){
  if(state.search){$('crumbs').innerHTML='<button>Search results for “'+esc(state.search)+'”</button>';return}
  var parts=state.prefix.split('/').filter(Boolean),acc='',h='<button data-go="">All files</button>';
  parts.forEach(function(p){acc+=p+'/';h+='<span>›</span><button data-go="'+acc+'">'+esc(label(acc))+'</button>'});
  $('crumbs').innerHTML=h;
}
function label(k){return k==='shared/'?'Shared':k==='_private/'?'Private':base(k)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function render(){
  nav();crumbs();
  $('vl').classList.toggle('on',state.view==='list');$('vg').classList.toggle('on',state.view==='grid');
  var items=state.folders.map(function(f){return{key:f,folder:true}}).concat(state.files);
  var L=$('list');
  if(!items.length){L.innerHTML='<div class="empty">'+icon('',true).replace('width="26" height="22"','width="64" height="54"')+'<h2>'+(state.search?'Nothing matches':'Drop files here')+'</h2><div>'+(state.search?'Try another word.':'Or use the Upload button. Images, video, PDFs and fonts all work.')+'</div></div>';updSel();return}
  if(state.view==='grid'){
    L.innerHTML='<div class="grid">'+items.map(function(it){var k=esc(it.key);return '<div class="tile'+(state.sel.has(it.key)?' sel':'')+'" data-k="'+k+'"'+(it.folder?' data-folder="1"':'')+'><input type="checkbox" class="chk" aria-label="Select '+esc(base(it.key))+'"'+(state.sel.has(it.key)?' checked':'')+'><div class="pv">'+(!it.folder&&isImg(it.type)?'<img loading="lazy" alt="" src="'+pubOrApi(it.key)+'">':icon(it.type,it.folder).replace(/width="\d+" height="\d+"/,'width="54" height="54"'))+'</div><div class="cap">'+esc(it.folder?label(it.key):base(it.key))+'</div></div>'}).join('')+'</div>';
  } else {
    L.innerHTML='<table><thead><tr><th style="width:28px"><input type="checkbox" class="chk" id="all" aria-label="Select all"></th><th>Name</th><th class="col-date" style="width:140px">Modified</th><th class="col-size" style="width:100px">Size</th><th style="width:150px"></th></tr></thead><tbody>'+items.map(function(it){var k=esc(it.key);return '<tr class="row'+(state.sel.has(it.key)?' sel':'')+'" data-k="'+k+'"'+(it.folder?' data-folder="1"':'')+'><td><input type="checkbox" class="chk" aria-label="Select '+esc(base(it.key))+'"'+(state.sel.has(it.key)?' checked':'')+'></td><td><div class="name"><div class="thumb">'+(!it.folder&&isImg(it.type)?'<img loading="lazy" alt="" src="'+pubOrApi(it.key)+'">':icon(it.type,it.folder))+'</div><b>'+esc(it.folder?label(it.key):(state.search?it.key:base(it.key)))+'</b></div></td><td class="col-date muted">'+(it.folder?'':when(it.uploaded))+'</td><td class="col-size muted">'+(it.folder?'':size(it.size))+'</td><td><div class="acts">'+(it.folder?'':'<button class="ib" data-act="copy" title="Copy link" aria-label="Copy link">🔗</button><button class="ib" data-act="dl" title="Download" aria-label="Download">⬇</button>')+'<button class="ib" data-act="more" title="More" aria-label="More">⋯</button></div></td></tr>'}).join('')+'</tbody></table>';
  }
  updSel();
}
function raw(k,dl){return '/api/raw?key='+encodeURIComponent(k)+(dl?'&dl=1':'')}
function pubOrApi(k){return raw(k)}
function updSel(){var n=state.sel.size;$('selbar').classList.toggle('show',n>0);$('selcount').textContent=n+' selected'}
function open(key,folder){if(folder)return load(key);preview(key)}
function preview(key){
  var f=state.files.find(function(x){return x.key===key})||{key:key,type:''};var u=raw(key);var t=f.type||'';
  $('pvname').textContent=base(key);$('pvdl').href=raw(key,1);$('pvdl').setAttribute('download',base(key));
  var b=$('pvbody');
  b.innerHTML=isImg(t)?'<img alt="" src="'+u+'">':/^video/.test(t)?'<video controls src="'+u+'"></video>':/^audio/.test(t)?'<audio controls src="'+u+'"></audio>':/pdf/.test(t)?'<iframe src="'+u+'" title="Preview"></iframe>':'<div class="empty" style="border:0">'+icon(t,false).replace(/width="\d+" height="\d+"/,'width="60" height="72"')+'<h2>No preview for this file</h2><div>Download it to open it.</div></div>';
  var p=pub(key);$('pvurl').value=p||'Private files have no public link.';$('pvcopy').disabled=!p;
  $('pv').classList.add('show');
}
function copy(key){var p=pub(key);if(!p){toast('Private files have no public link.');return}navigator.clipboard.writeText(p).then(function(){toast('Link copied')})}
function ask(title,value,okText){return new Promise(function(res){$('dlgt').textContent=title;$('dlgi').value=value||'';$('dlgok').textContent=okText||'Save';$('dlgwrap').classList.add('show');setTimeout(function(){var i=$('dlgi');i.focus();var d=i.value.lastIndexOf('.');i.setSelectionRange(0,d>0?d:i.value.length)},10);
  $('dlg').onsubmit=function(e){e.preventDefault();$('dlgwrap').classList.remove('show');res($('dlgi').value.trim())};$('dlgc').onclick=function(){$('dlgwrap').classList.remove('show');res(null)}})}
async function rename(key){var folder=key.endsWith('/');var n=await ask('Rename',base(key));if(!n||n===base(key))return;if(/[\/\\]/.test(n)){toast('Names can’t contain slashes.');return}
  var parent=key.replace(/[^\/]+\/?$/,'');try{await call('/api/move',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({from:key,to:parent+n+(folder?'/':'')})});toast('Renamed');load(state.prefix)}catch(e){toast(e.message)}}
async function move(keys){var d=await ask('Move to folder',state.prefix,'Move');if(d===null)return;d=d.replace(/^\/+/,'');if(d&&!d.endsWith('/'))d+='/';
  try{for(var k of keys){var to=d+base(k)+(k.endsWith('/')?'/':'');if(to!==k)await call('/api/move',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({from:k,to:to})})}toast('Moved');load(state.prefix)}catch(e){toast(e.message)}}
async function del(keys){var fold=keys.filter(function(k){return k.endsWith('/')}).length;if(!confirm('Delete '+(keys.length===1?'“'+base(keys[0])+'”':keys.length+' items')+'?'+(fold?' Everything inside the folder goes too.':'')+' This can’t be undone.'))return;
  try{await call('/api/file',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({keys:keys})});toast('Deleted');load(state.prefix)}catch(e){toast(e.message)}}
function download(keys){keys.filter(function(k){return!k.endsWith('/')}).forEach(function(k,i){setTimeout(function(){var a=document.createElement('a');a.href=raw(k,1);a.download=base(k);document.body.appendChild(a);a.click();a.remove()},i*250)})}
function menu(key,x,y){var folder=key.endsWith('/');var m=$('menu');m.innerHTML=(folder?'<button data-m="open">Open</button>':'<button data-m="preview">Preview</button><button data-m="copy">Copy link</button><button data-m="dl">Download</button>')+'<button data-m="rename">Rename</button><button data-m="move">Move</button><button data-m="del" style="color:#c4221f">Delete</button>';
  m.style.left=Math.min(x,innerWidth-200)+'px';m.style.top=Math.min(y,innerHeight-260)+'px';m.classList.add('show');
  m.onclick=function(e){var a=e.target.dataset.m;m.classList.remove('show');if(a==='open')load(key);if(a==='preview')preview(key);if(a==='copy')copy(key);if(a==='dl')download([key]);if(a==='rename')rename(key);if(a==='move')move([key]);if(a==='del')del([key])}}
// uploads
var queue=[],active=0;
function upload(files,dest){
  if(dest===''){toast('Open a site folder or Shared first, then upload.');return}
  $('ups').classList.add('show');
  Array.prototype.forEach.call(files,function(f){var rel=(f.webkitRelativePath||f._rel||f.name);var li=document.createElement('li');li.innerHTML=esc(rel)+'<div class="pb"><i></i></div>';$('uplist').prepend(li);queue.push({f:f,key:dest+rel,li:li})});
  pump();
}
function pump(){while(active<3&&queue.length){var j=queue.shift();active++;send(j)}$('uptitle').textContent=active||queue.length?'Uploading '+(active+queue.length)+' left':'Uploads complete'}
function send(j){var x=new XMLHttpRequest();x.open('PUT','/api/file?key='+encodeURIComponent(j.key));x.setRequestHeader('content-type',j.f.type||'application/octet-stream');
  x.upload.onprogress=function(e){if(e.lengthComputable)j.li.querySelector('i').style.width=(e.loaded/e.total*100)+'%'};
  x.onload=function(){j.li.querySelector('i').style.width='100%';if(x.status>=300){j.li.style.color='#c4221f';j.li.lastChild.remove();j.li.append(' (failed)')}done()};x.onerror=function(){j.li.style.color='#c4221f';done()};x.send(j.f);
  function done(){active--;pump();if(!active&&!queue.length){toast('Upload finished');load(state.prefix)}}}
// drag and drop, folders too
var dragN=0;
addEventListener('dragenter',function(e){if(!e.dataTransfer.types.includes('Files'))return;dragN++;$('dropto').textContent=state.prefix?label(state.prefix):'a folder';$('drop').classList.add('show')});
addEventListener('dragleave',function(){if(--dragN<=0){dragN=0;$('drop').classList.remove('show')}});
addEventListener('dragover',function(e){e.preventDefault()});
addEventListener('drop',async function(e){e.preventDefault();dragN=0;$('drop').classList.remove('show');var items=e.dataTransfer.items;var out=[];
  if(items&&items[0]&&items[0].webkitGetAsEntry){var entries=Array.prototype.map.call(items,function(i){return i.webkitGetAsEntry()}).filter(Boolean);for(var en of entries)await walk(en,'',out)}else out=Array.prototype.slice.call(e.dataTransfer.files);
  upload(out,state.prefix)});
function walk(en,path,out){return new Promise(function(res){if(en.isFile)en.file(function(f){f._rel=path+f.name;out.push(f);res()},res);else if(en.isDirectory){var r=en.createReader(),all=[];(function read(){r.readEntries(async function(es){if(!es.length){for(var c of all)await walk(c,path+en.name+'/',out);res()}else{all=all.concat(es);read()}},res)})()}else res()})}
// paste images
addEventListener('paste',function(e){var fs=Array.prototype.filter.call(e.clipboardData.files||[],Boolean);if(fs.length&&!/input|textarea/i.test(document.activeElement.tagName))upload(fs,state.prefix)});
// events
document.addEventListener('click',function(e){
  if(!e.target.closest('#menu'))$('menu').classList.remove('show');
  var go=e.target.closest('[data-go]');if(go){load(go.dataset.go);return}
  var row=e.target.closest('[data-k]');if(!row)return;var key=row.dataset.k;
  if(e.target.classList.contains('chk')){e.target.checked?state.sel.add(key):state.sel.delete(key);row.classList.toggle('sel',e.target.checked);updSel();return}
  var act=e.target.closest('[data-act]');if(act){var a=act.dataset.act;if(a==='copy')copy(key);if(a==='dl')download([key]);if(a==='more'){var r=act.getBoundingClientRect();menu(key,r.left-140,r.bottom+4)}return}
  open(key,row.dataset.folder);
});
document.addEventListener('contextmenu',function(e){var row=e.target.closest('[data-k]');if(!row)return;e.preventDefault();menu(row.dataset.k,e.clientX,e.clientY)});
document.addEventListener('change',function(e){if(e.target.id==='all'){var on=e.target.checked;state.sel.clear();if(on)state.folders.concat(state.files.map(function(f){return f.key})).forEach(function(k){state.sel.add(k)});render()}});
$('up').onclick=function(){$('file').click()};$('file').onchange=function(){upload(this.files,state.prefix);this.value=''};
$('nf').onclick=async function(){if(state.prefix===''){toast('Open a site folder or Shared first.');return}var n=await ask('New folder','','Create');if(!n)return;try{await call('/api/folder',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:state.prefix+n})});load(state.prefix)}catch(e){toast(e.message)}};
$('vl').onclick=function(){state.view='list';localStorage.setItem('sm-view','list');render()};$('vg').onclick=function(){state.view='grid';localStorage.setItem('sm-view','grid');render()};
$('sdl').onclick=function(){download([...state.sel])};$('smv').onclick=function(){move([...state.sel])};$('sdel').onclick=function(){del([...state.sel])};$('sclr').onclick=function(){state.sel.clear();render()};
$('pvx').onclick=function(){$('pv').classList.remove('show');$('pvbody').innerHTML=''};$('pvcopy').onclick=function(){navigator.clipboard.writeText($('pvurl').value).then(function(){toast('Link copied')})};
$('upx').onclick=function(){$('ups').classList.remove('show');$('uplist').innerHTML=''};
$('out').onclick=async function(){var r=await fetch('/api/logout',{method:'POST'});var j=await r.json().catch(function(){return{}});if(j.access)location.href='/cdn-cgi/access/logout';else location.reload()};
var qt;$('q').addEventListener('input',function(){clearTimeout(qt);var v=this.value.trim();qt=setTimeout(async function(){if(!v){load(state.prefix);return}state.search=v;var j=await call('/api/search?q='+encodeURIComponent(v));state.folders=[];state.files=j.files;state.sel.clear();render()},250)});
addEventListener('keydown',function(e){if(e.key==='Escape'){$('pv').classList.remove('show');$('menu').classList.remove('show');$('pvbody').innerHTML=''}if((e.key==='Delete'||e.key==='Backspace')&&state.sel.size&&!/input|textarea/i.test(document.activeElement.tagName))del([...state.sel])});
load(decodeURIComponent((location.hash||'#/').slice(2)));
})();
</script></body></html>`;
