#!/usr/bin/env node
// The SEO engine: find the searches and AI questions a site should win, see which ones it already
// answers, and write briefs and drafts for the rest.
//
//   npm run seo -- coverage --site gohappyclub.com     which targets have a page; writes _seo/report.md
//   npm run seo -- discover --site gohappyclub.com     adds autocomplete ideas to _seo/targets.yml (needs the web)
//   npm run seo -- brief    --site gohappyclub.com     writes a brief for each gap to _seo/briefs/
//   npm run seo -- draft    --site gohappyclub.com --slug <slug> [--publish]
//                                                      drafts the page from its brief with Claude (needs credentials)
//
// Targets live in sites/<domain>/_seo/targets.yml. The build ignores everything under _seo/.
import fs from "node:fs";
import path from "node:path";
import { loadConfig } from "../lib/site.mjs";
import {
  TARGETS_FILE, appendTargets, brief, briefMarkdown, coverage, expandSeeds, loadTargets, newIdeas,
  parseFrontMatter, parseSuggest, reportMarkdown, sitePages, suggestUrl, validateTargets, words,
} from "../lib/seo-engine.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const command = args[0];
const opt = (name) => { const i = args.indexOf(`--${name}`); return i > -1 ? args[i + 1] : undefined; };
const flag = (name) => args.includes(`--${name}`);
const fail = (msg) => { console.error(msg); process.exit(1); };

const domain = opt("site");
if (!["coverage", "discover", "brief", "draft"].includes(command) || !domain) {
  fail("Usage: npm run seo -- <coverage|discover|brief|draft> --site <domain> [--slug <slug>] [--limit <n>] [--publish]");
}
const siteDir = path.join(ROOT, "sites", domain);
if (!fs.existsSync(siteDir)) fail(`No site at sites/${domain}/`);
const config = loadConfig(siteDir);
const { file: targetsFile, seeds, modifiers, targets } = loadTargets(siteDir);
const problems = validateTargets(targets);
if (problems.length) fail(`${TARGETS_FILE} has problems:\n  ${problems.join("\n  ")}`);
const pages = sitePages(siteDir);
const rel = (f) => path.relative(ROOT, f);

if (command === "coverage") {
  const rows = coverage(targets, pages);
  const out = path.join(siteDir, "_seo", "report.md");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, reportMarkdown(domain, rows));
  const want = rows.filter((r) => r.status === "want");
  const gaps = want.filter((r) => !r.covered);
  console.log(`${domain}: ${want.length - gaps.length} of ${want.length} targets have a page, ${gaps.length} gaps.`);
  for (const g of gaps) console.log(`  gap  ${g.query}${g.closest ? `  (closest ${g.closest}, ${g.score})` : ""}`);
  for (const r of want.filter((r) => r.covered && !targets.find((t) => t.query === r.query)?.page)) {
    console.log(`  ok   ${r.query} -> ${r.page} (matched ${r.score})`);
  }
  console.log(`Wrote ${rel(out)}`);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, fs.readFileSync(out, "utf8") + "\n");
}

if (command === "discover") {
  const base = seeds.length ? seeds : config.goals?.keywords ?? [];
  if (!base.length) fail(`Add seeds to ${TARGETS_FILE} or goals.keywords to _config.yml first.`);
  const queries = expandSeeds(base, modifiers);
  const limit = Number(opt("limit") ?? 0) || Infinity;
  const seedWords = [...new Set(base.flatMap((s) => words(s)))];
  const found = [];
  let failed = 0;
  for (const q of queries) {
    try {
      const res = await fetch(suggestUrl(q), { headers: { "user-agent": "seo-machine (+https://github.com/danecjensen/seo-machine)" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      found.push(...parseSuggest(await res.text()));
    } catch (err) {
      failed++;
      if (failed === 1) console.warn(`Autocomplete lookup failed for "${q}": ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 250)); // be gentle with the endpoint
  }
  if (failed === queries.length) fail("Every autocomplete lookup failed; check the network.");
  const ideas = newIdeas(found, targets, seedWords).slice(0, limit);
  if (ideas.length) {
    const text = fs.existsSync(targetsFile) ? fs.readFileSync(targetsFile, "utf8") : "";
    fs.mkdirSync(path.dirname(targetsFile), { recursive: true });
    fs.writeFileSync(targetsFile, appendTargets(text, ideas));
  }
  console.log(`${domain}: ${queries.length} lookups, ${found.length} suggestions, ${ideas.length} new ideas added to ${rel(targetsFile)}.`);
  for (const i of ideas) console.log(`  idea  ${i.query} (${i.type})`);
}

const gapsToWrite = () => coverage(targets, pages).filter((r) => r.status === "want" && !r.covered)
  .map((r) => targets.find((t) => t.query === r.query));

if (command === "brief") {
  const dir = path.join(siteDir, "_seo", "briefs");
  fs.mkdirSync(dir, { recursive: true });
  const only = opt("slug");
  let n = 0;
  for (const t of gapsToWrite()) {
    const b = brief(t, pages, targets, config);
    if (only && b.slug !== only) continue;
    fs.writeFileSync(path.join(dir, `${b.slug}.md`), briefMarkdown(b, domain));
    console.log(`  brief  ${b.url}`);
    n++;
  }
  console.log(`Wrote ${n} briefs to ${rel(dir)}/`);
}

if (command === "draft") {
  const slug = opt("slug");
  if (!slug) fail("draft needs --slug <slug> (run brief first to see the slugs).");
  const target = gapsToWrite().find((t) => brief(t, pages, targets, config).slug === slug);
  if (!target) fail(`No open gap with slug "${slug}". Run coverage and brief to see them.`);
  const b = brief(target, pages, targets, config);
  const out = path.join(siteDir, b.url.slice(1, -1) + ".md");
  if (fs.existsSync(out) && !flag("force")) fail(`${rel(out)} already exists; pass --force to replace it.`);
  const { draftPage } = await import("../lib/seo-draft.mjs");
  const example = pages.find((p) => p.url.startsWith("/guides/") && p.url !== "/guides/");
  const exampleText = example ? fs.readFileSync(path.join(siteDir, example.file), "utf8") : "";
  const text = await draftPage({ brief: briefMarkdown(b, domain), site: config, example: exampleText, publish: flag("publish") });
  const { data } = parseFrontMatter(text);
  if (!data.title || !data.description) fail("The draft came back without a title or description; nothing was written.");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, text.endsWith("\n") ? text : text + "\n");
  console.log(`Wrote ${rel(out)}${flag("publish") ? "" : " as a draft (published: false). Read it, then delete that line to publish."}`);
  console.log(`Check it with: npm run build -- --site ${domain} --strict --verbose`);
}
