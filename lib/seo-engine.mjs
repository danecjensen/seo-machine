// The SEO engine: which searches and AI questions a site wants to win, which page answers each one,
// and what to write next. scripts/seo.mjs is the command-line front end; everything here is pure and tested.
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";

export const TARGETS_FILE = "_seo/targets.yml";
export const TYPES = ["search", "ai"];
export const STATUSES = ["want", "idea", "skip"];

// Words that carry no meaning for matching a query to a page.
const STOP = new Set(("a an and are as at be best by can do does for from how i in is it my of on or should the " +
  "to vs versus what when where which who why will with you your our we get").split(" "));

export const words = (text = "") =>
  String(text).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9\s]/g, " ").split(/\s+/)
    .filter((w) => w && !STOP.has(w)).map((w) => w.replace(/(?<=[a-z]{3})(es|s)$/, ""));

export const slugify = (text) =>
  String(text).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "");

export function parseFrontMatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { data: {}, body: text };
  return { data: YAML.parse(m[1]) ?? {}, body: text.slice(m[0].length) };
}

// The URL a page builds to, Jekyll style: about.md -> /about/, guides/index.md -> /guides/.
export function pageUrl(rel) {
  const p = rel.replace(/\\/g, "/").replace(/\.(md|html)$/, "");
  if (p === "index") return "/";
  return "/" + p.replace(/\/index$/, "") + "/";
}

// Every published page of a site with the fields that say what it is about.
export function sitePages(siteDir) {
  const pages = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith("_") || entry.name.startsWith(".") || entry.name === "assets" || entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { walk(full); continue; }
      if (!/\.(md|html)$/.test(entry.name) || entry.name === "README.md") continue;
      const { data, body } = parseFrontMatter(fs.readFileSync(full, "utf8"));
      if (!data.title || data.published === false || data.noindex || data.redirect_to) continue;
      const rel = path.relative(siteDir, full);
      pages.push({
        file: rel.replace(/\\/g, "/"),
        url: typeof data.permalink === "string" ? data.permalink : pageUrl(rel),
        title: data.title, heading: data.heading ?? data.title, keyword: data.keyword ?? "",
        description: data.description ?? "", questions: (data.faq ?? []).map((f) => f.q).filter(Boolean),
        words: body.split(/\s+/).filter(Boolean).length,
      });
    }
  };
  walk(siteDir);
  return pages.sort((a, b) => a.url.localeCompare(b.url));
}

// How well a page answers a query: the share of the query's words found in what the page is about.
// Keyword, title and heading count fully; the description and FAQ questions count half.
// A page covers a query at COVERED or above, or when the query matches its keyword or an FAQ question exactly.
export function score(query, page) {
  const q = [...new Set(words(query))];
  if (!q.length) return 0;
  const strong = new Set(words([page.keyword, page.title, page.heading].join(" ")));
  const weak = new Set(words([page.description, ...page.questions].join(" ")));
  let total = 0;
  for (const w of q) total += strong.has(w) ? 1 : weak.has(w) ? 0.5 : 0;
  const exact = page.questions.some((x) => words(x).join(" ") === q.join(" ")) ||
    words(page.keyword).join(" ") === q.join(" ");
  return exact ? 1 : Math.round((total / q.length) * 100) / 100;
}

export const COVERED = 0.85;

export function matchTarget(target, pages) {
  if (target.page) {
    const page = pages.find((p) => p.url === target.page);
    return { page, score: page ? 1 : 0, pinned: true };
  }
  let best = { page: undefined, score: 0 };
  for (const page of pages) {
    const s = score(target.query, page);
    if (s > best.score) best = { page, score: s };
  }
  return best;
}

export function loadTargets(siteDir) {
  const file = path.join(siteDir, TARGETS_FILE);
  if (!fs.existsSync(file)) return { file, seeds: [], targets: [] };
  const data = YAML.parse(fs.readFileSync(file, "utf8")) ?? {};
  return { file, seeds: data.seeds ?? [], modifiers: data.modifiers, targets: data.targets ?? [] };
}

export function validateTargets(targets) {
  const problems = [];
  const seen = new Set();
  targets.forEach((t, i) => {
    const where = `target ${i + 1}${t?.query ? ` ("${t.query}")` : ""}`;
    if (!t || typeof t.query !== "string" || !t.query.trim()) problems.push(`${where}: needs a query`);
    if (t?.type && !TYPES.includes(t.type)) problems.push(`${where}: type must be one of ${TYPES.join(", ")}`);
    if (t?.status && !STATUSES.includes(t.status)) problems.push(`${where}: status must be one of ${STATUSES.join(", ")}`);
    if (t?.page && !/^\/.*\/$|^\/$/.test(t.page)) problems.push(`${where}: page must be a site path like /guides/x/`);
    const key = words(t?.query).join(" ");
    if (key && seen.has(key)) problems.push(`${where}: duplicate of an earlier query`);
    seen.add(key);
  });
  return problems;
}

// One row per target that isn't skipped: which page answers it, or that nothing does yet.
export function coverage(targets, pages) {
  return targets.filter((t) => (t.status ?? "want") !== "skip").map((t) => {
    const m = matchTarget(t, pages);
    const covered = Boolean(m.page) && m.score >= COVERED;
    return { ...t, type: t.type ?? "search", status: t.status ?? "want", covered,
      page: covered ? m.page.url : undefined, closest: !covered && m.page ? m.page.url : undefined, score: m.score };
  });
}

export function reportMarkdown(domain, rows, date = new Date()) {
  const want = rows.filter((r) => r.status === "want");
  const gaps = want.filter((r) => !r.covered);
  const ideas = rows.filter((r) => r.status === "idea");
  const line = (r) => `| ${r.query} | ${r.type} | ${r.covered ? r.page : r.closest ? `none (closest ${r.closest}, ${r.score})` : "none"} |`;
  return [
    `# SEO coverage for ${domain}`, "",
    `Updated ${date.toISOString().slice(0, 10)} by \`npm run seo -- coverage --site ${domain}\`.`, "",
    `${want.length - gaps.length} of ${want.length} targets have a page. ${gaps.length} still need one.` +
      (ideas.length ? ` ${ideas.length} new ideas wait for review.` : ""), "",
    "## Gaps", "", gaps.length ? "| Query | Type | Page |\n| --- | --- | --- |\n" + gaps.map(line).join("\n") : "None.", "",
    "## Covered", "", "| Query | Type | Page |\n| --- | --- | --- |\n" + (want.filter((r) => r.covered).map(line).join("\n") || "| none | | |"), "",
    ...(ideas.length ? ["## Ideas to review", "",
      "Found by `discover`. Change `status: idea` to `want` to plan a page, or `skip` to drop it.", "",
      "| Query | Type | Page |\n| --- | --- | --- |\n" + ideas.map(line).join("\n"), ""] : []),
  ].join("\n");
}

// Autocomplete queries to try for each seed: the seed itself and the seed with question words around it.
export const DEFAULT_MODIFIERS = ["", "how to", "what is", "best", "vs", "ideas", "for", "cost", "minimum", "near me"];
export function expandSeeds(seeds, modifiers = DEFAULT_MODIFIERS) {
  const out = [];
  for (const seed of seeds) for (const m of modifiers) {
    const q = !m ? seed : ["how to", "what is", "best"].includes(m) ? `${m} ${seed}` : `${seed} ${m}`;
    if (!out.includes(q)) out.push(q);
  }
  return out;
}

export const suggestUrl = (q) => "https://suggestqueries.google.com/complete/search?client=firefox&hl=en&q=" + encodeURIComponent(q);
export function parseSuggest(body) {
  try {
    const data = JSON.parse(body);
    return Array.isArray(data?.[1]) ? data[1].filter((s) => typeof s === "string") : [];
  } catch { return []; }
}

// A query reads as a question someone would ask an AI assistant rather than type into a search box.
export const isQuestion = (q) => /^(how|what|which|why|when|where|who|is|are|can|do|does|should)\b/i.test(q.trim()) || /\?$/.test(q);

// New suggestions that aren't already targets, as `idea` targets.
export function newIdeas(suggestions, targets, seedWords = []) {
  const have = new Set(targets.map((t) => words(t.query).join(" ")));
  const ideas = [];
  for (const s of suggestions) {
    const q = s.trim().toLowerCase();
    const key = words(q).join(" ");
    if (!key || have.has(key)) continue;
    if (seedWords.length && !words(q).some((w) => seedWords.includes(w))) continue;
    have.add(key);
    ideas.push({ query: q, type: isQuestion(q) ? "ai" : "search", status: "idea", source: "google-suggest" });
  }
  return ideas;
}

// Add targets to targets.yml, keeping its comments and order.
export function appendTargets(text, additions) {
  const doc = YAML.parseDocument(text || "targets: []\n");
  if (!doc.has("targets")) doc.set("targets", doc.createNode([]));
  const list = doc.get("targets");
  for (const t of additions) list.add(doc.createNode(t));
  return doc.toString({ lineWidth: 0 });
}

// What a writer (person or model) needs to make the page for one gap.
export function brief(target, pages, targets, site) {
  const slug = target.slug ?? slugify(target.query);
  const q = new Set(words(target.query));
  const related = pages.map((p) => ({ p, n: words([p.keyword, p.title].join(" ")).filter((w) => q.has(w)).length }))
    .filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 4).map((x) => x.p);
  const near = targets.filter((t) => t !== target && t.type === "ai" && words(t.query).filter((w) => q.has(w)).length >= 2)
    .slice(0, 4).map((t) => t.query);
  return {
    slug, url: `/${target.section ?? "guides"}/${slug}/`, keyword: target.keyword ?? target.query, query: target.query,
    type: target.type ?? "search", intent: target.intent ?? (isQuestion(target.query) ? "informational" : "commercial"),
    notes: target.notes, sources: target.sources ?? [], related: related.map((p) => ({ url: p.url, title: p.title })),
    questions: [...new Set([...(isQuestion(target.query) ? [target.query] : []), ...near])],
    audience: site.goals?.audience, cta: site.goals?.cta?.url,
  };
}

export function briefMarkdown(b, domain) {
  return [
    `# Brief: ${b.query}`, "",
    `- **Site:** ${domain}`, `- **Page:** ${b.url} (file \`${b.url.slice(1, -1)}.md\`)`,
    `- **Keyword:** ${b.keyword}`, `- **Kind:** ${b.type === "ai" ? "a question people ask AI assistants" : "a search"}, ${b.intent}`,
    ...(b.audience ? [`- **Audience:** ${b.audience}`] : []), "",
    "## Rules", "",
    "- Put the keyword in the title (60 characters or fewer), the description (50 to 160), the h1 and the first 150 words.",
    "- Answer the query in the first two sentences, then give the detail.",
    "- At least 250 words, plain language, short sections with `##` headings.",
    "- Add 2 to 4 `faq` entries in the front matter; they become FAQPage structured data.",
    "- Don't invent facts about the business: no prices, minimums, turnaround times or claims the site doesn't already make.",
    "- Quote a number only with a link to the study or page it comes from.", "",
    "## Link to", "", ...(b.related.length ? b.related.map((r) => `- [${r.title}](${r.url})`) : ["- (no close pages yet)"]),
    ...(b.cta ? [`- [Sign up](${b.cta})`] : []), "",
    ...(b.questions.length ? ["## Questions to answer", "", ...b.questions.map((x) => `- ${x}`), ""] : []),
    ...(b.sources.length ? ["## Sources", "", ...b.sources.map((s) => `- ${s}`), ""] : []),
    ...(b.notes ? ["## Notes", "", b.notes, ""] : []),
  ].join("\n");
}
