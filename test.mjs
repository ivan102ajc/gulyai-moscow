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
  1090,
);
console.log("planner ok");
for (const p of places) assert(p.point[1] > 37.55 && p.point[1] < 37.7, p.name);
import { decode } from "./src/planner.ts";
import test from "node:test";
test("компания не часы", () => {
  let x = parse(
    "Завтра с друзьями 4 человека на авто в 9:30 на 2 часа до 3 000 ₽",
  );
  assert.deepEqual(
    [x.people, x.hours, x.time, x.mode, x.budget],
    [4, 2, "09:30", "Авто", 3000],
  );
  assert.equal(parse("в 12:00 до 18:00").budget, 5000);
  assert.equal(parse("в 12:00 до 18:00").hours, 6);
  assert.deepEqual(parse("метро Театральная").interests, []);
});
test("кино и кафе без вымышленных сеансов", () => {
  let x = parse("Кино и кафе на Арбате завтра в 12:00");
  let rows = plan(x, suggest(x)).rows;
  assert(rows.some((y) => y.p.type === "Кафе"));
  assert(rows.some((y) => y.p.type === "Кино"));
  assert(rows.every((y) => y.wait < 60));
});
test("нет посторонних мест", () => {
  assert.deepEqual(suggest(a, [places[15]]), [15]);
  assert.deepEqual(suggest(a, []), []);
});
test("некорректные ссылки", () => {
  for (const bad of [
    { time: "25:99" },
    { date: "2027-02-29" },
    { hours: -3 },
    { people: 1.5 },
    { budget: -1 },
    { mode: "other" },
  ])
    assert(
      !decode(
        encodeURIComponent(JSON.stringify({ a: { ...a, ...bad }, ids: [1] })),
      ),
    );
});
