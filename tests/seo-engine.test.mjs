// The SEO engine finds which page answers each target and writes what to make next.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import {
  appendTargets, brief, briefMarkdown, coverage, expandSeeds, isQuestion, matchTarget, newIdeas, pageUrl,
  parseSuggest, reportMarkdown, sitePages, slugify, validateTargets, words,
} from "../lib/seo-engine.mjs";
import { prompt } from "../lib/seo-draft.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const page = (o) => ({ url: "/x/", title: "", heading: "", keyword: "", description: "", questions: [], ...o });

describe("matching queries to pages", () => {
  test("words drop filler and plurals", () => {
    assert.deepEqual(words("Which hats do people keep?"), ["hat", "people", "keep"]);
    assert.equal(slugify("Embroidered vs. Printed Hats?"), "embroidered-vs-printed-hats");
  });

  test("page URLs follow Jekyll", () => {
    assert.equal(pageUrl("index.md"), "/");
    assert.equal(pageUrl("guides/index.md"), "/guides/");
    assert.equal(pageUrl("products/custom-hats.md"), "/products/custom-hats/");
  });

  test("a page whose keyword matches covers the query; a near miss does not", () => {
    const hats = page({ url: "/products/custom-hats/", keyword: "custom hats", title: "Custom Hats With Your Logo",
      description: "Caps, dad hats and trucker hats embroidered or printed." });
    const rows = coverage([
      { query: "custom hats with logo" },
      { query: "dad hat vs baseball cap" },
    ], [hats]);
    assert.equal(rows[0].covered, true);
    assert.equal(rows[0].page, "/products/custom-hats/");
    assert.equal(rows[1].covered, false);
    assert.equal(rows[1].closest, "/products/custom-hats/");
  });

  test("an exact FAQ question counts as covered, and a pinned page always wins", () => {
    const guide = page({ url: "/guides/a/", questions: ["How long do people keep promotional hats?"] });
    assert.equal(matchTarget({ query: "how long do people keep promotional hats" }, [guide]).score, 1);
    assert.equal(matchTarget({ query: "anything", page: "/guides/a/" }, [guide]).page, guide);
    assert.equal(matchTarget({ query: "anything", page: "/missing/" }, [guide]).score, 0);
  });

  test("skipped targets drop out and the report lists gaps first", () => {
    const rows = coverage([{ query: "x y", status: "skip" }, { query: "custom socks" }, { query: "sock ideas", status: "idea" }],
      [page({ url: "/s/", keyword: "custom socks" })]);
    assert.equal(rows.length, 2);
    const md = reportMarkdown("example.com", rows, new Date("2026-12-16"));
    assert.match(md, /1 of 1 targets have a page\. 0 still need one\. 1 new ideas wait for review\./);
    assert.match(md, /## Ideas to review/);
  });

  test("target files are checked", () => {
    assert.deepEqual(validateTargets([{ query: "a b" }, { query: "custom socks", type: "ai", page: "/s/" }]), []);
    const problems = validateTargets([{}, { query: "x", type: "tv" }, { query: "y", page: "s" }, { query: "Y" }]);
    assert.equal(problems.length, 4);
  });
});

describe("finding new targets", () => {
  test("seeds expand into autocomplete lookups", () => {
    const q = expandSeeds(["custom hats"], ["", "how to", "vs"]);
    assert.deepEqual(q, ["custom hats", "how to custom hats", "custom hats vs"]);
  });

  test("suggestions become new ideas, questions marked for AI answers", () => {
    const suggestions = parseSuggest(JSON.stringify(["custom hats", ["Custom hats with logo", "how to wash custom hats", "pizza near me"]]));
    const ideas = newIdeas(suggestions, [{ query: "custom hats with logo" }], ["hat"]);
    assert.deepEqual(ideas, [{ query: "how to wash custom hats", type: "ai", status: "idea", source: "google-suggest" }]);
    assert.deepEqual(parseSuggest("not json"), []);
    assert.equal(isQuestion("are promo products worth it"), true);
    assert.equal(isQuestion("custom socks"), false);
  });

  test("new ideas are added without losing the file's comments", () => {
    const text = "# keep me\ntargets:\n  - { query: custom hats } # and me\n";
    const out = appendTargets(text, [{ query: "hat ideas", status: "idea" }]);
    assert.match(out, /# keep me/);
    assert.match(out, /# and me/);
    assert.match(out, /query: hat ideas/);
  });
});

describe("briefs and drafts", () => {
  test("a brief links to related pages and repeats the rules", () => {
    const b = brief({ query: "trucker hat vs baseball cap", type: "search" },
      [page({ url: "/products/custom-hats/", title: "Custom Hats", keyword: "custom hats" })], [], { goals: { cta: { url: "/signup/" } } });
    assert.equal(b.url, "/guides/trucker-hat-vs-baseball-cap/");
    const md = briefMarkdown(b, "example.com");
    assert.match(md, /\[Custom Hats\]\(\/products\/custom-hats\/\)/);
    assert.match(md, /Don't invent facts/);
  });

  test("the draft prompt carries the rules, the brief and where to save the page", () => {
    const p = prompt({ brief: "# Brief: x", site: { title: "T", url: "https://t.example", description: "d" }, example: "---\ntitle: e\n---\n", file: "sites/t.example/guides/x.md" });
    assert.match(p, /never invent facts/);
    assert.match(p, /# Brief: x/);
    assert.match(p, /published: false/);
    assert.match(p, /sites\/t\.example\/guides\/x\.md/);
    assert.match(p, /--site t\.example --strict/);
  });
});

describe("the gohappyclub.com targets", () => {
  test("load, validate and every pinned page exists", () => {
    const dir = path.join(ROOT, "sites/gohappyclub.com");
    const pages = sitePages(dir);
    const rows = spawnSync("node", ["scripts/seo.mjs", "coverage", "--site", "gohappyclub.com"], { cwd: copy(), encoding: "utf8" });
    assert.equal(rows.status, 0, rows.stderr);
    assert.match(rows.stdout, /targets have a page/);
    assert.ok(pages.some((p) => p.url === "/guides/embroidered-vs-printed-hats/"));
  });
});

// Run the CLI on a copy so the real report isn't rewritten by tests.
function copy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "seo-engine-"));
  for (const item of ["package.json", "scripts", "lib"]) fs.cpSync(path.join(ROOT, item), path.join(dir, item), { recursive: true });
  fs.cpSync(path.join(ROOT, "sites/gohappyclub.com"), path.join(dir, "sites/gohappyclub.com"), { recursive: true });
  fs.symlinkSync(path.join(ROOT, "node_modules"), path.join(dir, "node_modules"));
  process.on("exit", () => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
