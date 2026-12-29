import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const { rows, stamp, metro } = JSON.parse(readFileSync("public/moscow.json"));
console.log(
  stamp,
  rows.length,
  metro.length,
  rows.filter((r) => r[6]).length,
  rows.filter((r) => r[7]).length,
);
assert(rows.length > 5000 && metro.length > 150);
assert.equal(new Set(rows.map((r) => r[0])).size, rows.length);
assert(
  rows.every(
    ([id, name, type, x, y]) =>
      id > 100 && name && type && x > 55 && x < 56.2 && y > 36 && y < 39,
  ),
);
console.log(Object.keys(Object.groupBy(rows, (r) => r[2])));
import * as db from "./src/data.ts";
import * as planner from "./src/planner.ts";
assert.equal(typeof db.loadCity, "function");
db.loadCity({ rows, stamp, metro });
assert.equal(db.places.length, rows.length);
assert(db.byId[0].name === "Красная площадь");
const cafe = db.places.find((x) => x.type === "Кафе" && x.hours);
assert(cafe && !("rating" in cafe));
assert.equal(
  planner.available("Mo-Fr 09:00-17:00", "2026-12-29", 600, 30),
  true,
);
assert.equal(
  planner.available("Mo-Fr 09:00-17:00", "2026-12-29", 1000, 30),
  false,
);
assert.equal(planner.available("", "2026-12-29", 600, 30), null);
assert.equal(planner.parse("у метро Сокол").start, "Сокол");
assert(
  planner.decode(
    encodeURIComponent(
      JSON.stringify({ a: planner.parse(""), ids: [cafe.id] }),
    ),
  ),
);
