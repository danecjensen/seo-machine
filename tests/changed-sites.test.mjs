// Pull requests build only the sites they can change.
import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { listSites, sitesFor } from "../lib/changed-sites.mjs";

const SITES = ["bannergoods.com", "gohappyclub.com", "ledger.example", "plumbing.example"];

test("a change inside one site builds only that site", () => {
  assert.deepEqual(sitesFor(["sites/gohappyclub.com/guides/a.md", "loop/drafts/x.md", ""], SITES), ["gohappyclub.com"]);
  assert.deepEqual(sitesFor(["sites/plumbing.example/about.md", "sites/bannergoods.com/_config.yml"], SITES),
    ["bannergoods.com", "plumbing.example"]);
});

test("shared code, this workflow and unknown paths build every site", () => {
  for (const file of ["theme/_layouts/page.html", "lib/html.mjs", "scripts/build.mjs", "lighthouse/budgets.default.json",
    "package-lock.json", ".github/workflows/sites.yml", "sites/README.md", "new-folder/x.js"]) {
    assert.deepEqual(sitesFor(["sites/gohappyclub.com/index.md", file], SITES), SITES, file);
  }
});

test("notes, drafts, the media worker and tests build nothing", () => {
  assert.deepEqual(sitesFor(["README.md", "docs/a.md", "loop/backlog.md", "media/worker.js", "tests/lib.test.mjs",
    "studio.png", ".github/workflows/seo.yml"], SITES), []);
  assert.deepEqual(sitesFor(["sites/gone.example/index.md"], SITES), [], "a deleted site has nothing to build");
});

test("the site list is the folders with a _config.yml", () => {
  const sites = listSites(path.resolve(import.meta.dirname, "..", "sites"));
  assert.ok(sites.includes("ledger.example") && sites.includes("plumbing.example"));
  assert.deepEqual(sites, [...sites].sort());
});
