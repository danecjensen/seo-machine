// Google Search Console, read and worked on a schedule without a browser.
//
// Uses the Search Console API with a service account (secret GSC_SERVICE_ACCOUNT_JSON):
//   - sitemaps: submit a site's sitemap again when its newest <lastmod> is newer than Google's last read
//   - URL inspection: index status page by page (Google allows 2,000 a day and 600 a minute per site)
//   - search analytics: the searches each site shows for, with clicks, impressions and position
// Google's Indexing API only takes pages with JobPosting or BroadcastEvent data, so it isn't used.
// "Request indexing" has no API; the ranked list this writes is for a person in a signed-in browser.
// Node built-ins only.
import crypto from "node:crypto";

export const SCOPE = "https://www.googleapis.com/auth/webmasters";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const WEBMASTERS = "https://www.googleapis.com/webmasters/v3";
const INSPECT = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect";

const b64url = (buf) => Buffer.from(buf).toString("base64url");

/** A signed JWT that trades for an access token (RFC 7523), from a service account key. */
export function serviceAccountJwt(key, now = Math.floor(Date.now() / 1000)) {
  if (!key?.client_email || !key?.private_key) throw new Error("service account key needs client_email and private_key");
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({ iss: key.client_email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 }));
  const sig = crypto.createSign("RSA-SHA256").update(`${head}.${claims}`).sign(key.private_key);
  return `${head}.${claims}.${b64url(sig)}`;
}

export async function accessToken(key, fetchFn = fetch) {
  const res = await fetchFn(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: serviceAccountJwt(key) }),
  });
  if (!res.ok) throw new Error(`token: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  return (await res.json()).access_token;
}

export const property = (domain) => `sc-domain:${domain}`;

/** One API call. Throws with Google's message, which names the missing permission when there is one. */
export async function api(token, method, url, body, fetchFn = fetch) {
  const res = await fetchFn(url, {
    method,
    headers: { authorization: `Bearer ${token}`, ...(body && { "content-type": "application/json" }) },
    ...(body && { body: JSON.stringify(body) }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url.replace(/\?.*/, "")}: HTTP ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : {};
}

export const sitemapGet = (token, domain, feed, f) =>
  api(token, "GET", `${WEBMASTERS}/sites/${encodeURIComponent(property(domain))}/sitemaps/${encodeURIComponent(feed)}`, undefined, f);
export const sitemapSubmit = (token, domain, feed, f) =>
  api(token, "PUT", `${WEBMASTERS}/sites/${encodeURIComponent(property(domain))}/sitemaps/${encodeURIComponent(feed)}`, undefined, f);
export const inspect = (token, domain, url, f) =>
  api(token, "POST", INSPECT, { inspectionUrl: url, siteUrl: property(domain), languageCode: "en-US" }, f);
export const searchAnalytics = (token, domain, body, f) =>
  api(token, "POST", `${WEBMASTERS}/sites/${encodeURIComponent(property(domain))}/searchAnalytics/query`, body, f);

/** [{ url, lastmod }] from a sitemap.xml. */
export const sitemapEntries = (xml) =>
  [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, block]) => ({
    url: /<loc>([^<]+)<\/loc>/.exec(block)?.[1].replace(/&amp;/g, "&"),
    lastmod: /<lastmod>([^<]+)<\/lastmod>/.exec(block)?.[1],
  })).filter((e) => e.url);

/** Submit again only when the sitemap changed after Google's last submit or read. */
export function sitemapNeedsSubmit(entries, info) {
  if (!info) return true;
  const newest = entries.map((e) => Date.parse(e.lastmod ?? "")).filter(Number.isFinite).sort((a, b) => b - a)[0];
  const seen = Math.max(Date.parse(info.lastSubmitted ?? "") || 0, Date.parse(info.lastDownloaded ?? "") || 0);
  return newest !== undefined && newest > seen;
}

const HOUR = 3600e3;
/**
 * Which URLs to inspect this run, most useful first, within `budget`:
 * never inspected, then not indexed and older than 12 hours, then indexed and older than 3 days.
 */
export function pickUrls(urls, pages, now, budget) {
  const due = [];
  for (const url of urls) {
    const p = pages[url];
    const age = p?.checked ? now - Date.parse(p.checked) : Infinity;
    if (!p) due.push([0, 0, url]);
    else if (p.verdict !== "PASS" && age >= 12 * HOUR) due.push([1, -age, url]);
    else if (p.verdict === "PASS" && age >= 72 * HOUR) due.push([2, -age, url]);
  }
  return due.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, budget).map((d) => d[2]);
}

/** The fields worth keeping from one URL inspection result. */
export function pageState(result, checked) {
  const r = result?.inspectionResult?.indexStatusResult ?? {};
  return {
    checked,
    verdict: r.verdict ?? "UNKNOWN",
    coverage: r.coverageState ?? "",
    lastCrawl: r.lastCrawlTime ?? null,
    fetch: r.pageFetchState ?? "",
    robots: r.robotsTxtState ?? "",
    indexing: r.indexingState ?? "",
    googleCanonical: r.googleCanonical ?? null,
    userCanonical: r.userCanonical ?? null,
    referrers: (r.referringUrls ?? []).length,
  };
}

const COVERAGE_WEIGHT = [
  [/unknown to google/i, 3], // Google hasn't heard of it: a request helps most
  [/discovered/i, 2.5], // known but not crawled yet
  [/crawled/i, 0.5], // crawled and passed over: improve the page before asking again
];

/** Not-indexed pages ranked for a manual "Request indexing", best first. */
export function rankForRequest(pages, lastmods, now) {
  return Object.entries(pages)
    .filter(([, p]) => p.verdict !== "PASS")
    .map(([url, p]) => {
      const path = new URL(url).pathname;
      let score = COVERAGE_WEIGHT.find(([re]) => re.test(p.coverage))?.[1] ?? 1.5;
      if (/^\/tools\/./.test(path)) score += 1; // tools earn links
      if (/^\/(guides|tools)\/$/.test(path)) score += 1; // hubs lead Google to the rest
      const mod = Date.parse(lastmods[url] ?? "");
      if (Number.isFinite(mod) && now - mod < 14 * 24 * HOUR) score += 1; // new pages
      if (p.referrers === 0) score += 0.5;
      return { url, score, coverage: p.coverage || p.verdict, lastmod: lastmods[url] ?? "", referrers: p.referrers };
    })
    .sort((a, b) => b.score - a.score || (b.lastmod > a.lastmod ? 1 : -1));
}

/** Searches a page almost ranks for: shown often enough, but not yet on page one. */
export function nearMisses(rows, { minImpressions = 3, from = 8, to = 40 } = {}) {
  return rows.filter((r) => r.impressions >= minImpressions && r.position >= from && r.position <= to)
    .sort((a, b) => b.impressions - a.impressions);
}

const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : "0%");

/** The daily summary the loop reads. */
export function summaryMarkdown(sites, now) {
  const out = [`# Search Console, ${new Date(now).toISOString().slice(0, 16).replace("T", " ")} UTC`, "",
    "Written by `.github/workflows/search-console.yml`. The loop reads this before it picks a play.", ""];
  for (const s of sites) {
    const pages = Object.values(s.pages);
    const indexed = pages.filter((p) => p.verdict === "PASS").length;
    out.push(`## ${s.domain}`, "",
      `- **Indexed:** ${indexed} of ${pages.length} inspected pages (${pct(indexed, pages.length)}).`,
      `- **Sitemap:** ${s.sitemap?.submitted ? "submitted again this run" : "unchanged"}; Google last read it ${s.sitemap?.lastDownloaded ?? "never"}.`,
      `- **Searches (28 days):** ${s.totals.impressions} impressions, ${s.totals.clicks} clicks.`, "");
    const why = {};
    for (const p of pages.filter((p) => p.verdict !== "PASS")) why[p.coverage || p.verdict] = (why[p.coverage || p.verdict] ?? 0) + 1;
    if (Object.keys(why).length) out.push("Not indexed, by reason:", "", ...Object.entries(why).map(([k, v]) => `- ${k}: ${v}`), "");
    const crawled = Object.entries(s.pages).filter(([, p]) => /crawled/i.test(p.coverage)).map(([u]) => u);
    if (crawled.length) out.push("Crawled but not indexed (improve or merge these before asking again):", "", ...crawled.map((u) => `- ${u}`), "");
    const orphans = Object.entries(s.pages).filter(([, p]) => p.verdict !== "PASS" && p.referrers === 0).map(([u]) => u);
    if (orphans.length) out.push(`Not indexed and no referring page Google knows of (link to these from indexed pages): ${orphans.length}`, "");
    const top = [...s.rows].sort((a, b) => b.impressions - a.impressions).slice(0, 10);
    if (top.length) {
      out.push("| Search | Page | Impressions | Clicks | Position |", "|---|---|---|---|---|",
        ...top.map((r) => `| ${r.query} | ${new URL(r.page).pathname} | ${r.impressions} | ${r.clicks} | ${r.position.toFixed(1)} |`), "");
    }
    const near = nearMisses(s.rows).slice(0, 8);
    if (near.length) out.push("Almost on page one (give these a section, a better title or more links):", "",
      ...near.map((r) => `- "${r.query}" on ${new URL(r.page).pathname}: position ${r.position.toFixed(1)}, ${r.impressions} impressions`), "");
    if (s.errors.length) out.push("Errors this run:", "", ...s.errors.map((e) => `- ${e}`), "");
  }
  return out.join("\n");
}

/** The ranked list for a person to work through in a signed-in browser (about 10 a day per site). */
export function requestListMarkdown(sites, now) {
  const out = [`# Request indexing, ${new Date(now).toISOString().slice(0, 10)}`, "",
    "Search Console > URL inspection > paste the URL > Request indexing. About 10 a day per site; asking twice doesn't help.",
    "Pages marked \"Crawled\" were read and passed over: improve them before asking again.", ""];
  for (const s of sites) {
    const ranked = rankForRequest(s.pages, s.lastmods, now).filter((r) => !/crawled/i.test(r.coverage)).slice(0, 10);
    out.push(`## ${s.domain}`, "", ranked.length ? "" : "Nothing waiting: every inspected page is indexed.");
    ranked.forEach((r, i) => out.push(`${i + 1}. ${r.url} (${r.coverage}${r.lastmod ? `, updated ${r.lastmod.slice(0, 10)}` : ""})`));
    out.push("");
  }
  return out.join("\n");
}
