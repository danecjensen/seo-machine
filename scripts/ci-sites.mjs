#!/usr/bin/env node
// The sites a CI run builds, as a JSON list for the workflow's matrix.
//
//   node scripts/ci-sites.mjs                                       every site
//   git diff --name-only HEAD^1 HEAD | node scripts/ci-sites.mjs --changed
//                                                                   only the sites those files can affect
//
// Node built-ins only (see lib/changed-sites.mjs), so it runs before npm ci.
import fs from "node:fs";
import path from "node:path";
import { listSites, sitesFor } from "../lib/changed-sites.mjs";

const sites = listSites(path.resolve(import.meta.dirname, "..", "sites"));
const changed = process.argv.includes("--changed") ? fs.readFileSync(0, "utf8").split("\n") : null;
console.log(JSON.stringify(changed ? sitesFor(changed, sites) : sites));
