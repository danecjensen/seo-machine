// Scheduled Search Console work: auth, what to inspect, what to submit and what to ask a person to request.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import path from "node:path";
import { test } from "node:test";
import {
  accessToken, nearMisses, pageState, pickUrls, rankForRequest, requestListMarkdown, SCOPE, serviceAccountJwt,
  sitemapEntries, sitemapNeedsSubmit, summaryMarkdown,
} from "../lib/search-console.mjs";

const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const KEY = { client_email: "loop@example.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) };
const NOW = Date.parse("2026-12-31T12:00:00Z");

test("the service account JWT is signed RS256 with the webmasters scope", () => {
  const jwt = serviceAccountJwt(KEY, 1000);
  const [h, c, sig] = jwt.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(h, "base64url")), { alg: "RS256", typ: "JWT" });
  const claims = JSON.parse(Buffer.from(c, "base64url"));
  assert.equal(claims.iss, KEY.client_email);
  assert.equal(claims.scope, SCOPE);
  assert.equal(claims.exp - claims.iat, 3600);
  assert.ok(crypto.createVerify("RSA-SHA256").update(`${h}.${c}`).verify(publicKey, Buffer.from(sig, "base64url")));
  assert.throws(() => serviceAccountJwt({}), /client_email/);
});

test("accessToken trades the JWT for a token", async () => {
  let body;
  const token = await accessToken(KEY, async (url, init) => {
    body = new URLSearchParams(init.body);
    return new Response(JSON.stringify({ access_token: "t0k" }), { status: 200 });
  });
  assert.equal(token, "t0k");
  assert.equal(body.get("grant_type"), "urn:ietf:params:oauth:grant-type:jwt-bearer");
});

test("a sitemap is submitted again only when it changed after Google last saw it", () => {
  const entries = sitemapEntries(`<urlset><url><loc>https://a.com/</loc><lastmod>2026-12-30</lastmod></url>
    <url><loc>https://a.com/x/?a=1&amp;b=2</loc></url></urlset>`);
  assert.deepEqual(entries, [{ url: "https://a.com/", lastmod: "2026-12-30" }, { url: "https://a.com/x/?a=1&b=2", lastmod: undefined }]);
  assert.equal(sitemapNeedsSubmit(entries, null), true, "never submitted");
  assert.equal(sitemapNeedsSubmit(entries, { lastDownloaded: "2026-12-29T10:00:00Z" }), true);
  assert.equal(sitemapNeedsSubmit(entries, { lastDownloaded: "2026-12-31T01:00:00Z" }), false);
  assert.equal(sitemapNeedsSubmit(entries, { lastSubmitted: "2026-12-31T01:00:00Z", lastDownloaded: "2026-12-01" }), false);
});

test("new pages are inspected first, then stale not-indexed ones, then stale indexed ones", () => {
  const h = (n) => new Date(NOW - n * 3600e3).toISOString();
  const pages = {
    "https://a.com/fresh-fail/": { verdict: "NEUTRAL", checked: h(2) },
    "https://a.com/old-fail/": { verdict: "NEUTRAL", checked: h(20) },
    "https://a.com/ok-recent/": { verdict: "PASS", checked: h(24) },
    "https://a.com/ok-old/": { verdict: "PASS", checked: h(100) },
  };
  const urls = ["https://a.com/ok-old/", "https://a.com/old-fail/", "https://a.com/new/", "https://a.com/fresh-fail/", "https://a.com/ok-recent/"];
  assert.deepEqual(pickUrls(urls, pages, NOW, 10), ["https://a.com/new/", "https://a.com/old-fail/", "https://a.com/ok-old/"]);
  assert.deepEqual(pickUrls(urls, pages, NOW, 1), ["https://a.com/new/"]);
});

test("inspection results keep the fields the loop uses", () => {
  const p = pageState({ inspectionResult: { indexStatusResult: { verdict: "NEUTRAL", coverageState: "Discovered - currently not indexed",
    referringUrls: ["https://a.com/"], pageFetchState: "PAGE_FETCH_STATE_UNSPECIFIED" } } }, "2026-12-31T00:00:00Z");
  assert.equal(p.coverage, "Discovered - currently not indexed");
  assert.equal(p.referrers, 1);
  assert.equal(pageState({}, "x").verdict, "UNKNOWN");
});

test("the request list ranks unknown and discovered pages, tools and new pages first, and leaves out crawled ones", () => {
  const pages = {
    "https://a.com/guides/old/": { verdict: "NEUTRAL", coverage: "Discovered - currently not indexed", referrers: 1 },
    "https://a.com/tools/calc/": { verdict: "NEUTRAL", coverage: "Discovered - currently not indexed", referrers: 1 },
    "https://a.com/guides/new/": { verdict: "NEUTRAL", coverage: "URL is unknown to Google", referrers: 0 },
    "https://a.com/guides/thin/": { verdict: "NEUTRAL", coverage: "Crawled - currently not indexed", referrers: 2 },
    "https://a.com/": { verdict: "PASS", coverage: "Submitted and indexed", referrers: 3 },
  };
  const lastmods = { "https://a.com/guides/new/": "2026-12-30", "https://a.com/guides/old/": "2026-11-01" };
  const ranked = rankForRequest(pages, lastmods, NOW).map((r) => r.url);
  assert.deepEqual(ranked.slice(0, 3), ["https://a.com/guides/new/", "https://a.com/tools/calc/", "https://a.com/guides/old/"]);
  assert.ok(!ranked.includes("https://a.com/"));
  const md = requestListMarkdown([{ domain: "a.com", pages, lastmods }], NOW);
  assert.match(md, /1\. https:\/\/a\.com\/guides\/new\//);
  assert.doesNotMatch(md, /thin/);
});

test("near misses are searches shown often but not yet on page one", () => {
  const rows = [
    { query: "a", page: "https://a.com/x/", impressions: 11, clicks: 0, position: 17 },
    { query: "b", page: "https://a.com/x/", impressions: 2, clicks: 0, position: 12 },
    { query: "c", page: "https://a.com/y/", impressions: 9, clicks: 1, position: 3 },
  ];
  assert.deepEqual(nearMisses(rows).map((r) => r.query), ["a"]);
  const md = summaryMarkdown([{ domain: "a.com", pages: { "https://a.com/x/": { verdict: "PASS" } }, rows, totals: { impressions: 22, clicks: 1 },
    sitemap: { submitted: false, lastDownloaded: "2026-12-29" }, errors: [] }], NOW);
  assert.match(md, /Indexed:\*\* 1 of 1/);
  assert.match(md, /"a" on \/x\/: position 17\.0/);
});

test("without the Google key the script says so and succeeds", () => {
  const r = spawnSync(process.execPath, [path.resolve(import.meta.dirname, "..", "scripts", "search-console.mjs"), "--data", "/tmp/gsc-test"],
    { env: { ...process.env, GSC_SERVICE_ACCOUNT_JSON: "" }, encoding: "utf8" });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /GSC_SERVICE_ACCOUNT_JSON isn't set/);
});
