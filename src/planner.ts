import { places, stations, type Place } from "./data.ts";
export const date = (n = 0) =>
  new Date(Date.now() + 10800000 + n * 86400000).toISOString().slice(0, 10);
export const clock = (n: number) =>
  `${String(Math.floor(n / 60) % 24).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
export const minutes = (s: string) =>
  Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
export const money = (n: number) =>
  n ? n.toLocaleString("ru") + " ₽" : "Бесплатно";
export const duration = (n: number) =>
  [
    Math.floor(n / 60) ? Math.floor(n / 60) + " ч" : "",
    n % 60 ? (n % 60) + " мин" : "",
  ]
    .join(" ")
    .trim() || "0 мин";
export const distance = (a: number[], b: number[]) =>
  Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 63) * 1.24;
export const types = [...new Set(places.map((p) => p.type))];
export function parse(text: string) {
  const q = text.toLowerCase(),
    now = new Date(Date.now() + 10800000),
    hour = now.getUTCHours() + 1,
    day = now.getUTCDay();
  const start =
    Object.keys(stations).find((k) =>
      q.includes(k.toLowerCase().slice(0, -2)),
    ) ||
    (/арбат/.test(q)
      ? "Арбатская"
      : /патриарш/.test(q)
        ? "Маяковская"
        : "Охотный Ряд");
  const pair = q.includes("свидан"),
    kids = /дет|реб[её]н/.test(q);
  const n = /суббот|выходн/.test(q)
    ? (6 - day + 7) % 7
    : q.includes("завтра")
      ? 1
      : hour >= 21 && !q.includes("сегодня")
        ? 1
        : 0;
  const digits = q
    .replace(/(\d)\s+(?=\d)/g, "$1")
    .match(/(?:до\s*|бюджет\s*)(\d+)/);
  return {
    start,
    date: date(n),
    time:
      q.match(/(?:[01]\d|2[0-3]):[0-5]\d/)?.[0] ||
      clock(
        60 *
          Math.min(23, Math.max(!n ? hour : 0, q.includes("вечер") ? 18 : 12)),
      ),
    hours: Math.min(12, Number(q.match(/(\d+)\s*ч/)?.[1] || 5)),
    budget: q.includes("бесплат")
      ? 0
      : digits
        ? Number(digits[1])
        : q.includes("недорог")
          ? 1500
          : 5000,
    people: kids || pair ? 2 : q.includes("друз") ? 3 : 1,
    format: kids
      ? "С детьми"
      : pair
        ? "Свидание"
        : q.includes("друз")
          ? "С друзьями"
          : "Любой",
    mood: q.includes("тихо") ? "Тихо" : "Любая",
    mode: "Пешком",
    rain: q.includes("дожд"),
    interests: types.filter(
      (x) =>
        q.includes(x.toLowerCase().slice(0, 4)) ||
        (x === "Кафе" && q.includes("кофе")) ||
        (x === "Виды" && q.includes("красив")),
    ),
  };
}
export type Pref = ReturnType<typeof parse>;
export type Trip = { a: Pref; ids: number[] };
export function plan(a: Pref, ids: number[]) {
  let prev = stations[a.start],
    end = minutes(a.time),
    km = 0,
    cost = 0;
  const rows = ids.map((id) => {
    const p = places[id],
      d = distance(prev, p.point),
      travel = Math.ceil(
        a.mode === "Пешком"
          ? d * 13
          : a.mode === "Авто"
            ? d * 3 + 6
            : d * 4 + 8,
      ),
      arrival = end + travel;
    const begin =
      p.slots?.map((h) => h * 60).find((t) => t >= arrival) ??
      Math.max(arrival, p.open * 60);
    end = begin + p.min;
    prev = p.point;
    km += d;
    cost += p.price * a.people;
    const issue =
      p.slots && !p.slots.includes(begin / 60)
        ? "Нет сеанса"
        : end > p.close * 60
          ? "Уже закрыто"
          : a.format === "С детьми" && p.age
            ? "Проверьте возраст"
            : cost > a.budget
              ? "Выше бюджета"
              : end - minutes(a.time) > a.hours * 60
                ? "Не хватает времени"
                : "";
    return { p, travel, begin, end, wait: begin - arrival, issue };
  });
  return { rows, km, cost, total: end - minutes(a.time) };
}
export function score(p: Place, a: Pref, ids: number[]) {
  const d = distance(
    ids.length ? places[ids.at(-1)!].point : stations[a.start],
    p.point,
  );
  return (
    d * 4 +
    (a.rain && p.outside ? 6 : 0) +
    (a.interests.includes(p.type) ? -9 : 0) +
    (ids.some((i) => places[i].type === p.type) ? 3 : 0) +
    (["Свидание", "С друзьями", "С детьми", "Тихо", "Активно"].some(
      (v, i) =>
        [a.format, a.mood].includes(v) &&
        [
          "Виды Кафе Ресторан",
          "Клуб Бар Концерт",
          "Детям Парк",
          "Парк Музей",
          "Клуб Парк",
        ]
          .at(i)
          ?.includes(p.type),
    )
      ? -2
      : 0)
  );
}
export function suggest(a: Pref) {
  const ids: number[] = [];
  while (ids.length < 6) {
    const p = places
      .filter(
        (p) =>
          !ids.includes(p.id) && !plan(a, [...ids, p.id]).rows.at(-1)?.issue,
      )
      .sort((x, y) => score(x, a, ids) - score(y, a, ids))[0];
    if (!p) break;
    ids.push(p.id);
  }
  return ids;
}
export function decode(s: string): Trip | null {
  try {
    const { a, ids } = JSON.parse(decodeURIComponent(s));
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > places.length ||
      !ids.every((i) => Number.isInteger(i) && places[i]) ||
      new Set(ids).size !== ids.length ||
      !Object.hasOwn(stations, a.start) ||
      !Object.entries(parse("")).every(([k, v]) => typeof a[k] === typeof v) ||
      !Array.isArray(a.interests) ||
      !a.interests.every((v: string) => types.includes(v)) ||
      !/^\d\d:\d\d$/.test(a.time) ||
      !/^\d{4}-\d\d-\d\d$/.test(a.date) ||
      a.people < 1 ||
      a.people > 30
    )
      return null;
    return { a, ids };
  } catch {
    return null;
  }
}
