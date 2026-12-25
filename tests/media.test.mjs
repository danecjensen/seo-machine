import assert from "node:assert/strict";
import { test } from "node:test";
import worker, { validKey, typeOf } from "../media/worker.js";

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
  assert.match(locked, /ADMIN_PASSWORD/);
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
