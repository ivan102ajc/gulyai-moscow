import assert from "node:assert/strict";
import { places } from "./src/data.ts";
assert(places.length >= 30);
assert.equal(new Set(places.map((x) => x.name)).size, places.length);
console.log(places.length);
import { parse, plan, suggest } from "./src/planner.ts";
const a = parse("Бесплатно на ВДНХ на 5 часов");
a.time = "12:00";
assert.equal(a.start, "ВДНХ");
assert.equal(a.budget, 0);
const r = plan(a, suggest(a));
assert(r.rows.length >= 3 && !r.cost && r.total <= 300);
assert.equal(
  plan({ ...a, time: "18:00", start: "Арбатская", budget: 5000 }, [10]).rows[0]
    .begin,
  1140,
);
console.log("planner ok");
for (const p of places) assert(p.point[1] > 37.55 && p.point[1] < 37.7, p.name);
