import assert from "node:assert/strict";
import { test } from "node:test";
import worker, { validKey, typeOf, accessUser, resetAccessCache } from "../media/worker.js";

// A small in-memory stand-in for an R2 bucket.
class Bucket {
  constructor() { this.m = new Map(); }
  async put(k, v, o) {
    const b = v == null ? new Uint8Array() : typeof v === "string" ? new TextEncoder().encode(v) : new Uint8Array(await new Response(v).arrayBuffer());
    this.m.set(k, { b, ct: o?.httpMetadata?.contentType, up: new Date() });
  }
  async get(k) {
    const o = this.m.get(k);
    if (!o) return null;
    return { body: o.b, httpMetadata: { contentType: o.ct }, httpEtag: '"e"', writeHttpMetadata(h) { if (o.ct) h.set("content-type", o.ct); } };
  }
  async head(k) { return this.m.get(k) || null; }
  async delete(k) { (Array.isArray(k) ? k : [k]).forEach((x) => this.m.delete(x)); }
  async list({ prefix = "", delimiter } = {}) {
    const objects = [], dp = new Set();
    for (const [k, o] of [...this.m].sort()) {
      if (!k.startsWith(prefix)) continue;
      const rest = k.slice(prefix.length);
      if (delimiter && rest.includes("/")) { dp.add(prefix + rest.split("/")[0] + "/"); continue; }
      objects.push({ key: k, size: o.b.length, uploaded: o.up, httpMetadata: { contentType: o.ct } });
    }
    return { objects, delimitedPrefixes: [...dp], truncated: false };
  }
}

const BASE = "https://seo-machine-media.example.workers.dev";
async function signedIn(env) {
  const r = await worker.fetch(new Request(BASE + "/api/login", { method: "POST", body: JSON.stringify({ password: env.ADMIN_PASSWORD }) }), env);
  return { cookie: r.headers.get("set-cookie").split(";")[0] };
}
const put = (env, h, key, body, type) => worker.fetch(new Request(BASE + "/api/file?key=" + encodeURIComponent(key), { method: "PUT", headers: { ...h, "content-type": type }, body }), env);

test("media library: the library and its API need the password", async () => {
  const env = { BUCKET: new Bucket(), ADMIN_PASSWORD: "test-only-password" };
  assert.equal((await worker.fetch(new Request(BASE + "/api/list"), env)).status, 401);
  const bad = await worker.fetch(new Request(BASE + "/api/login", { method: "POST", body: JSON.stringify({ password: "wrong" }) }), env);
  assert.equal(bad.status, 401);
  const h = await signedIn(env);
  assert.match(await (await worker.fetch(new Request(BASE + "/", { headers: h }), env)).text(), /id="up"/);
  const locked = await (await worker.fetch(new Request(BASE + "/"), { BUCKET: env.BUCKET })).text();
  assert.match(locked, /email sign-in/);
});

test("media library: upload, list, serve, rename and delete", async () => {
  const env = { BUCKET: new Bucket(), ADMIN_PASSWORD: "test-only-password" };
  const h = await signedIn(env);
  assert.equal((await put(env, h, "gohappyclub.com/hero.png", "PNG", "image/png")).status, 200);
  await put(env, h, "shared/logo.svg", "<svg/>", "image/svg+xml");
  await put(env, h, "_private/notes.txt", "hi", "text/plain");

  const root = await (await worker.fetch(new Request(BASE + "/api/list?prefix=", { headers: h }), env)).json();
  assert.deepEqual(root.folders, ["_private/", "gohappyclub.com/", "shared/"]);

  const pub = await worker.fetch(new Request(BASE + "/f/gohappyclub.com/hero.png"), env);
  assert.equal(pub.status, 200);
  assert.equal(pub.headers.get("content-type"), "image/png");
  assert.equal((await worker.fetch(new Request(BASE + "/f/_private/notes.txt"), env)).status, 404);
  assert.equal((await worker.fetch(new Request(BASE + "/api/raw?key=_private/notes.txt", { headers: h }), env)).status, 200);

  // A site's media domain looks in its own folder, then in shared/.
  assert.equal((await worker.fetch(new Request("https://media.gohappyclub.com/hero.png"), env)).status, 200);
  const svg = await worker.fetch(new Request("https://media.gohappyclub.com/logo.svg"), env);
  assert.equal(svg.status, 200);
  assert.ok(svg.headers.get("content-security-policy"));

  const mv = await worker.fetch(new Request(BASE + "/api/move", { method: "POST", headers: h, body: JSON.stringify({ from: "gohappyclub.com/hero.png", to: "gohappyclub.com/home.png" }) }), env);
  assert.equal(mv.status, 200);
  const found = await (await worker.fetch(new Request(BASE + "/api/search?q=home", { headers: h }), env)).json();
  assert.deepEqual(found.files.map((f) => f.key), ["gohappyclub.com/home.png"]);

  await worker.fetch(new Request(BASE + "/api/file", { method: "DELETE", headers: h, body: JSON.stringify({ keys: ["gohappyclub.com/"] }) }), env);
  assert.deepEqual([...env.BUCKET.m.keys()].sort(), ["_private/notes.txt", "shared/logo.svg"]);
});

test("media library: unsafe keys are refused", () => {
  assert.equal(validKey("a/../b"), false);
  assert.equal(validKey("/root.png"), false);
  assert.equal(validKey("bannergoods.com/hats/blue.jpg"), true);
  assert.equal(typeOf("x.WEBP"), "image/webp");
});

// ---------- Cloudflare Access sign-in ----------

const TEAM = "example-team.cloudflareaccess.com";
const AUD = "test-aud-tag";
const b64url = (bytes) => Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function accessSetup() {
  const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid: "k1", alg: "RS256" };
  const sign = async (claims, kid = "k1") => {
    const head = b64url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", kid, typ: "JWT" })));
    const body = b64url(new TextEncoder().encode(JSON.stringify(claims)));
    const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, new TextEncoder().encode(head + "." + body));
    return head + "." + body + "." + b64url(new Uint8Array(sig));
  };
  const fetcher = async (url) => {
    assert.equal(url, `https://${TEAM}/cdn-cgi/access/certs`);
    return new Response(JSON.stringify({ keys: [jwk] }));
  };
  const now = Math.floor(Date.now() / 1000);
  const good = { aud: [AUD], iss: `https://${TEAM}`, email: "owner@example.com", exp: now + 600, iat: now };
  return { sign, fetcher, good };
}

test("Access: a valid token for the right app and email opens the library", async () => {
  resetAccessCache();
  const { sign, fetcher, good } = await accessSetup();
  const env = { BUCKET: new Bucket(), ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ACCESS_EMAILS: "Owner@example.com" };
  const req = (t, viaCookie) => new Request(BASE + "/", { headers: viaCookie ? { cookie: "CF_Authorization=" + t } : { "cf-access-jwt-assertion": t } });
  assert.equal(await accessUser(req(await sign(good)), env, fetcher), "owner@example.com");
  assert.equal(await accessUser(req(await sign(good), true), env, fetcher), "owner@example.com");
  assert.equal(await accessUser(req(await sign({ ...good, aud: ["other-app"] })), env, fetcher), "");
  assert.equal(await accessUser(req(await sign({ ...good, iss: "https://evil.cloudflareaccess.com" })), env, fetcher), "");
  assert.equal(await accessUser(req(await sign({ ...good, exp: good.iat - 10 })), env, fetcher), "");
  assert.equal(await accessUser(req(await sign({ ...good, email: "someone@else.com" })), env, fetcher), "");
  assert.equal(await accessUser(req(await sign(good, "unknown-kid")), env, fetcher), "");
  const t = await sign(good);
  const tampered = t.split(".");
  tampered[1] = b64url(new TextEncoder().encode(JSON.stringify({ ...good, email: "owner@example.com", exp: good.exp + 99999 })));
  assert.equal(await accessUser(req(tampered.join(".")), env, fetcher), "");
  assert.equal(await accessUser(new Request(BASE + "/"), env, fetcher), "");
  assert.equal(await accessUser(req(t), { BUCKET: env.BUCKET }, fetcher), "", "no Access config means no Access sign-in");
});

test("Access: the full app and API open with a valid token, public files stay open", async () => {
  resetAccessCache();
  const { sign, fetcher, good } = await accessSetup();
  const env = { BUCKET: new Bucket(), ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD };
  await env.BUCKET.put("shared/a.png", "x", { httpMetadata: { contentType: "image/png" } });
  const realFetch = globalThis.fetch;
  globalThis.fetch = fetcher;
  try {
    const token = await sign(good);
    const page = await (await worker.fetch(new Request(BASE + "/", { headers: { "cf-access-jwt-assertion": token } }), env)).text();
    assert.doesNotMatch(page, /type="password"/);
    const list = await worker.fetch(new Request(BASE + "/api/list?prefix=shared/", { headers: { "cf-access-jwt-assertion": token } }), env);
    assert.equal(list.status, 200);
    assert.equal(list.headers.get("content-type"), "application/json");
    assert.equal((await worker.fetch(new Request(BASE + "/api/list?prefix=shared/"), env)).status, 401);
    const file = await worker.fetch(new Request(BASE + "/f/shared/a.png"), env);
    assert.equal(file.status, 200);
    const out = await (await worker.fetch(new Request(BASE + "/api/logout", { method: "POST", headers: { "cf-access-jwt-assertion": token } }), env)).json();
    assert.equal(out.access, true);
  } finally {
    globalThis.fetch = realFetch;
  }
});
