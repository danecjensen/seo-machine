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

const read = (f) => fs.readFileSync(new URL(`../sites/gohappyclub.com/${f}`, import.meta.url), "utf8");
const prices = YAML.parse(read("_data/show_prices.yml"));
const { workerCost, boxCost } = new Function(`${read("_includes/tools/show-cost.js")}; return { workerCost, boxCost };`)();

test("every open hall has prices, and each price names its show and its page", () => {
  assert.deepEqual(Object.keys(prices.halls).sort(), data.halls.filter((h) => h.diy !== "closed").map((h) => h.id).sort());
  for (const [id, h] of Object.entries(prices.halls)) {
    assert.ok(h.crew || h.nocrew, `${id}: a crew price, or why there is none`);
    for (const [what, x] of Object.entries(h)) {
      if (typeof x === "string") continue;
      assert.match(x.url, /^https:\/\/\S+$/, `${id} ${what}: url`);
      assert.ok(x.show, `${id} ${what}: show`);
      for (const extra of [x.also, x.faq]) if (extra?.url) assert.match(extra.url, /^https:\/\/\S+$/, `${id} ${what}: second url`);
    }
  }
});

test("crew prices go up with the hour and with a late order", () => {
  for (const [id, { crew }] of Object.entries(prices.halls)) {
    if (!crew) continue;
    for (const rates of [crew.early, crew.late, crew.site].filter(Boolean)) assert.deepEqual(rates, [...rates].sort((a, b) => a - b), id);
    if (crew.late) crew.late.forEach((r, i) => assert.ok(r > crew.early[i], `${id}: late costs more`));
    for (const day of ["wk", "sat", "sun"]) {
      assert.equal(crew[day][0][0], 0, `${id} ${day}: starts at midnight`);
      for (const [hour, b] of crew[day]) {
        assert.ok(hour >= 0 && hour < 24 && ["S", "O", "D", "?"].includes(b), `${id} ${day}`);
        if (b === "D") assert.ok(crew.early[2], `${id}: double time needs a price`);
      }
    }
  }
});

test("the sums follow each show's own billing rules", () => {
  const crew = { min: 1, step: 1, wk: [[0, "O"], [8, "S"], [16.5, "O"]], sat: [[0, "?"]] };
  assert.equal(workerCost(crew, [100, 150], "wk", 9, 2), 200);
  assert.equal(workerCost(crew, [100, 150], "wk", 9, 0.5), 100, "one hour at least");
  assert.equal(workerCost(crew, [100, 150], "wk", 9, 1.5), 200, "billed by the full hour");
  assert.equal(workerCost(crew, [100, 150], "wk", 16, 2), 275, "half an hour regular, then overtime");
  assert.equal(workerCost(crew, [100, 150], "sat", 9, 2), null, "no published price");
  assert.equal(workerCost(crew, [100, 150], "wk", 9, 0), 0);
  assert.equal(boxCost({ full: true }, 80, 120), 160);
  assert.equal(boxCost({ min: 200 }, 50, 90), 100);
  assert.equal(boxCost({}, 200, 50), 100);
});

test("the tool's script holds no stray template code", () => {
  assert.doesNotMatch(read("_includes/tools/show-labor.js").replace("{% include tools/show-cost.js %}", ""), /\{[{%]/);
  assert.doesNotMatch(read("_includes/tools/show-cost.js"), /\{[{%]/);
});
