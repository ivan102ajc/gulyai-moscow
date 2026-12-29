import { loadCity, byId } from "./src/data.ts";
import { parse, plan, score, discoveryPool, suggest } from "./src/planner.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
loadCity(JSON.parse(fs.readFileSync("public/moscow.json")));
for (const q of [
  "Завтра кофе и парк на Арбате",
  "Завтра свидание кафе и виды",
  "Завтра с детьми парк",
  "Завтра бесплатно парк",
]) {
  const a = parse(q);
  let ids = suggest(
    a,
    [...discoveryPool(a)].sort((x, y) => score(x, a, []) - score(y, a, [])),
  );
  const rows = plan(a, ids).rows;
  console.log(
    q,
    rows.map((x) => x.p.name),
  );
  if (q.includes("виды")) assert(rows.some((x) => x.p.type === "Виды"));
  assert(ids.length >= 2);
  assert(
    rows.filter((x) =>
      [
        "Кафе",
        "Ресторан",
        "Быстрая еда",
        "Кондитерская",
        "Пекарня",
        "Бар",
        "Мороженое",
        "Фуд-корт",
      ].includes(x.p.type),
    ).length <= 1,
  );
  assert(rows.every((x) => !x.issue));
  assert.equal(new Set(ids.map((i) => byId[i].name)).size, ids.length);
  if (q.includes("парк")) assert(rows.some((x) => x.p.type === "Парк"));
}
