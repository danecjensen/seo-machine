// Scheduled Search Console work for every live site. See lib/search-console.mjs.
//
//   GSC_SERVICE_ACCOUNT_JSON='{...}' node scripts/search-console.mjs --data <dir> [--site <domain>] [--budget 120]
//
// Without GSC_SERVICE_ACCOUNT_JSON it says so and exits 0, so the workflow can run before the key exists.
// Writes <dir>/<domain>.json (state), <dir>/SUMMARY.md and <dir>/REQUEST-INDEXING.md.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { listSites } from "../lib/changed-sites.mjs";
import { loadConfig } from "../lib/site.mjs";
import {
  accessToken, inspect, pageState, pickUrls, requestListMarkdown, searchAnalytics, sitemapEntries, sitemapGet,
  sitemapNeedsSubmit, sitemapSubmit, summaryMarkdown,
} from "../lib/search-console.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const { values } = parseArgs({
  options: { data: { type: "string", default: "search-console-data" }, site: { type: "string" }, budget: { type: "string", default: "120" } },
});
const keyJson = process.env.GSC_SERVICE_ACCOUNT_JSON;
if (!keyJson?.trim()) {
  console.log("Search Console: GSC_SERVICE_ACCOUNT_JSON isn't set, so there is nothing to do yet. See loop/search-console.md.");
  process.exit(0);
}

/** Real, live domains: skip *.example placeholders and any site with `search_console: false`. */
const sites = listSites(path.join(ROOT, "sites"))
  .filter((d) => !d.endsWith(".example") && (!values.site || d === values.site))
  .map((d) => ({ domain: d, config: loadConfig(path.join(ROOT, "sites", d)) }))
  .filter((s) => s.config.search_console !== false);

const dataDir = path.resolve(values.data);
fs.mkdirSync(dataDir, { recursive: true });
const token = await accessToken(JSON.parse(keyJson));
const now = Date.now();
const day = (offset) => new Date(now - offset * 86400e3).toISOString().slice(0, 10);
const results = [];

for (const { domain, config } of sites) {
  const file = path.join(dataDir, `${domain}.json`);
  const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  const s = { domain, pages: prev.pages ?? {}, rows: prev.rows ?? [], totals: prev.totals ?? { impressions: 0, clicks: 0 }, lastmods: {}, errors: [] };
  const base = config.url.replace(/\/$/, "");
  const feed = `${base}/sitemap.xml`;
  console.log(`== ${domain}`);

  // 1. Sitemap: read the live one, and submit it again only when it changed since Google last saw it.
  let entries = [];
  try {
    const res = await fetch(feed, { headers: { "user-agent": "seo-machine-search-console" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    entries = sitemapEntries(await res.text()).filter((e) => new URL(e.url).hostname === domain);
    for (const e of entries) s.lastmods[e.url] = e.lastmod ?? "";
  } catch (e) { s.errors.push(`sitemap fetch: ${e.message}`); }
  try {
    let info = null;
    try { info = await sitemapGet(token, domain, feed); } catch (e) { if (!/HTTP 404/.test(e.message)) throw e; }
    const submitted = entries.length > 0 && sitemapNeedsSubmit(entries, info);
    if (submitted) { await sitemapSubmit(token, domain, feed); console.log(`  sitemap submitted (${entries.length} URLs)`); }
    s.sitemap = { submitted, lastDownloaded: info?.lastDownloaded ?? null, lastSubmitted: submitted ? new Date(now).toISOString() : info?.lastSubmitted ?? null };
  } catch (e) { s.errors.push(`sitemap: ${e.message}`); s.sitemap = prev.sitemap; }

  // 2. Index status, page by page, within a per-run budget (Google: 2,000 a day, 600 a minute per site).
  // Pages that left the sitemap are dropped so the list stays current.
  const urls = entries.map((e) => e.url);
  for (const u of Object.keys(s.pages)) if (urls.length && !urls.includes(u)) delete s.pages[u];
  const todo = pickUrls(urls, s.pages, now, Number(values.budget));
  let done = 0;
  for (const url of todo) {
    try {
      s.pages[url] = pageState(await inspect(token, domain, url), new Date().toISOString());
      done++;
    } catch (e) {
      s.errors.push(`inspect ${new URL(url).pathname}: ${e.message}`);
      if (/HTTP (403|429)/.test(e.message)) break; // no permission or out of quota: stop for this site
    }
    await new Promise((r) => setTimeout(r, 150)); // well under 600 a minute
  }
  console.log(`  inspected ${done} of ${todo.length} due`);

  // 3. Searches for the last 28 days (Search Console data lags a couple of days).
  try {
    const data = await searchAnalytics(token, domain, { startDate: day(30), endDate: day(2), dimensions: ["query", "page"], rowLimit: 1000 });
    s.rows = (data.rows ?? []).map((r) => ({ query: r.keys[0], page: r.keys[1], clicks: r.clicks, impressions: r.impressions, position: r.position }));
    s.totals = s.rows.reduce((t, r) => ({ impressions: t.impressions + r.impressions, clicks: t.clicks + r.clicks }), { impressions: 0, clicks: 0 });
    console.log(`  ${s.rows.length} search rows`);
  } catch (e) { s.errors.push(`search analytics: ${e.message}`); }

  for (const err of s.errors) console.log(`  error: ${err}`);
  fs.writeFileSync(file, JSON.stringify({ updated: new Date(now).toISOString(), ...s }, null, 2) + "\n");
  results.push(s);
}

fs.writeFileSync(path.join(dataDir, "SUMMARY.md"), summaryMarkdown(results, now));
fs.writeFileSync(path.join(dataDir, "REQUEST-INDEXING.md"), requestListMarkdown(results, now));
console.log(`Wrote ${path.relative(process.cwd(), dataDir)}/SUMMARY.md and REQUEST-INDEXING.md`);
if (results.length && results.every((r) => r.errors.some((e) => /token|HTTP 40[13]/.test(e)))) process.exit(1);
