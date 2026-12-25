// Which sites a change can affect, so CI builds and Lighthouse-checks only those on a pull request.
// Node built-ins only: the workflow's discover job runs this without npm ci.
import fs from "node:fs";
import path from "node:path";

/** Every site folder with a _config.yml, sorted. */
export const listSites = (sitesDir) =>
  fs.readdirSync(sitesDir).filter((d) => fs.existsSync(path.join(sitesDir, d, "_config.yml"))).sort();

// Paths that never reach a built site: notes, the loop's drafts, the media worker, tests (the test
// job runs those) and the weekly SEO workflow.
const NO_SITE_OUTPUT = [
  /^README\.md$/, /^\.gitignore$/, /^[^/]+\.png$/, /^docs\//, /^loop\//, /^media\//, /^tests\//,
  /^\.github\/workflows\/seo\.yml$/,
];

/**
 * changed: repo-relative paths a change touches; sites: every site (listSites).
 * A file in sites/<domain>/ picks that site. A file outside sites/ that isn't in NO_SITE_OUTPUT
 * (theme/, lib/, scripts/, lighthouse/, package files, the sites workflow, anything new) picks every site.
 */
export function sitesFor(changed, sites) {
  const picked = new Set();
  for (const file of changed.map((f) => f.trim()).filter(Boolean)) {
    const site = /^sites\/([^/]+)\//.exec(file)?.[1];
    if (site) {
      if (sites.includes(site)) picked.add(site); // a deleted site has nothing left to build
      continue;
    }
    if (!NO_SITE_OUTPUT.some((re) => re.test(file))) return [...sites];
  }
  return sites.filter((s) => picked.has(s));
}
