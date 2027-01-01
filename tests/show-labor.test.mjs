// The facts behind gohappyclub.com/tools/trade-show-setup-help/: every hall can be checked and called.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import YAML from "yaml";

const data = YAML.parse(fs.readFileSync(new URL("../sites/gohappyclub.com/_data/show_labor.yml", import.meta.url), "utf8"));
const contacts = (h) => [h.desk, h.power, h.internet, ...h.crew].filter(Boolean);

test("every show hall has a rule, a source and a way to ask", () => {
  assert.equal(new Set(data.halls.map((h) => h.id)).size, data.halls.length);
  for (const h of data.halls) {
    assert.match(h.id, /^[a-z]+(-[a-z]+)*$/);
    assert.ok(["yes", "limit", "closed"].includes(h.diy), `${h.id}: diy`);
    assert.equal(h.diy === "limit", Boolean(h.limits), `${h.id}: limits go with diy: limit`);
    assert.ok(h.rule && h.carry && h.sources.length, `${h.id}: rule, carry and sources`);
    if (h.diy !== "closed") assert.ok(h.desk?.phone && h.power && h.internet && h.crew.length, `${h.id}: contacts`);
  }
});

test("phone numbers and links are well formed", () => {
  const all = [...data.halls.flatMap(contacts), ...data.contractors, ...data.companies];
  for (const c of all) {
    if (c.phone) assert.match(c.phone, /^\d{3}-\d{3}-\d{4}$/, c.who ?? c.name);
    if (c.email) assert.match(c.email, /^[^@\s]+@[^@\s]+\.[a-z]+$/, c.who ?? c.name);
    if (c.url) assert.match(c.url, /^https:\/\//, c.who ?? c.name);
  }
  for (const s of data.halls.flatMap((h) => h.sources)) assert.match(s.url, /^https:\/\//, s.name);
});

test("setup companies are in alphabetical order, so none is favored", () => {
  const names = data.companies.map((c) => c.name);
  assert.deepEqual(names, [...names].sort());
});
