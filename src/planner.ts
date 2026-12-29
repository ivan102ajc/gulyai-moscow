import OH from "opening_hours";
import { places, byId, types, stations, type Place } from "./data.ts";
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
export { types };
const schedules = new Map<string, OH | null>();
export function available(
  hours: string,
  day: string,
  minute: number,
  length = 1,
) {
  if (!hours || /PH|SH|sunrise|sunset|dawn|dusk/.test(hours)) return null;
  if (hours === "24/7") return true;
  try {
    if (!schedules.has(hours)) schedules.set(hours, new OH(hours));
    const oh = schedules.get(hours);
    if (!oh) return null;
    const start = new Date(day + "T00:00:00");
    start.setMinutes(minute);
    if (oh.getUnknown(start)) return null;
    if (!oh.getState(start)) return false;
    const end = new Date(start.getTime() + length * 60000);
    const change = oh.getNextChange(start, end);
    return !change || change >= end;
  } catch {
    schedules.set(hours, null);
    return null;
  }
}

export function parse(text: string) {
  const q = text.toLowerCase(),
    now = new Date(Date.now() + 10800000),
    hour = now.getUTCHours() + 1,
    day = now.getUTCDay();
  const start =
    Object.keys(stations)
      .sort((a, b) => b.length - a.length)
      .find((k) =>
        q.includes(
          k.endsWith("ая") ? k.toLowerCase().slice(0, -2) : k.toLowerCase(),
        ),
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
  const until = q.match(/до\s*((?:[01]?\d|2[0-3]):[0-5]\d)/);
  const rest = q.replace(until?.[0] || "", "");
  const explicit = rest
    .match(/(?:^|\D)((?:[01]?\d|2[0-3]):[0-5]\d)/)?.[1]
    ?.padStart(5, "0");
  const time =
    explicit ||
    clock(
      60 * Math.min(23, Math.max(!n ? hour : 0, q.includes("вечер") ? 18 : 12)),
    );
  const digits =
    rest
      .replace(/(\d)\s+(?=\d)/g, "$1")
      .match(/(?:до\s*|бюджет\s*:?\s*)(\d+)\s*(тыс|к(?![а-я]))?/) ||
    rest.match(/(\d+)\s*(тыс)?\s*(?:₽|руб)/);
  const hours = Number(q.match(/(\d+)\s*ч(?:ас[а-я]*|(?![а-я]))/)?.[1] || 5);
  return {
    start,
    date: date(n),
    time,
    hours: Math.max(
      1,
      Math.min(
        12,
        until
          ? Math.floor(
              (minutes(until[1].padStart(5, "0")) - minutes(time)) / 60,
            )
          : hours,
      ),
    ),
    budget: q.includes("бесплат")
      ? 0
      : digits
        ? Number(digits[1]) * (digits[2] ? 1000 : 1)
        : q.includes("недорог")
          ? 1500
          : 5000,
    people:
      Number(q.match(/(\d+)\s*(?:чел|персон|людей)/)?.[1]) ||
      (kids || pair || /вдво[её]м|двоих/.test(q)
        ? 2
        : q.includes("друз")
          ? 3
          : 1),
    format: kids
      ? "С детьми"
      : pair
        ? "Свидание"
        : q.includes("друз")
          ? "С друзьями"
          : "Любой",
    mood: q.includes("тихо") ? "Тихо" : "Любая",
    mode: /авто(?!бус)|машин/.test(q)
      ? "Авто"
      : /транспорт|автобус|на метро/.test(q)
        ? "Транспорт"
        : "Пешком",
    rain: q.includes("дожд"),
    interests: types.filter(
      (x) =>
        q
          .replace(/театральн[а-я]*/g, "")
          .includes(x.toLowerCase().slice(0, 4)) ||
        (x === "Кафе" && q.includes("кофе")) ||
        (x === "Виды" && q.includes("красив")),
    ),
  };
}
export type Pref = ReturnType<typeof parse>;
export type Trip = { a: Pref; ids: number[] };
export function nextStop(
  a: Pref,
  p: Place,
  prev: number[],
  end: number,
  cost: number,
  road?: number,
) {
  const d = road ?? distance(prev, p.point),
    travel = Math.ceil(
      a.mode === "Пешком" ? d * 13 : a.mode === "Авто" ? d * 3 + 6 : d * 4 + 8,
    ),
    arrival = end + travel;
  const begin = arrival;
  const status = available(p.hours, a.date, begin, p.min);
  end = begin + p.min;

  cost += p.price * a.people;
  const issue =
    status === false
      ? "Закрыто или закроется во время визита"
      : a.format === "С детьми" && p.age
        ? "Проверьте возраст"
        : cost > a.budget
          ? "Выше бюджета"
          : end - minutes(a.time) > a.hours * 60
            ? "Не хватает времени"
            : "";
  return { p, d, status, travel, begin, end, wait: begin - arrival, issue };
}
export function plan(
  a: Pref,
  ids: number[],
  roads?: ({ meters: number; gap: number } | null)[],
) {
  let prev = stations[a.start],
    end = minutes(a.time),
    km = 0,
    cost = 0;
  const rows = ids.map((id, i) => {
    const p = byId[id];
    const road = roads?.[i];
    const row = nextStop(
      a,
      p,
      prev,
      end,
      cost,
      road ? (road.meters + road.gap) / 1000 : undefined,
    );
    prev = p.point;
    end = row.end;
    km += row.d;
    cost += p.price * a.people;
    return row;
  });
  return { rows, km, cost, total: end - minutes(a.time) };
}
export function score(p: Place, a: Pref, ids: number[]) {
  const d = distance(
    ids.length ? byId[ids.at(-1)!].point : stations[a.start],
    p.point,
  );
  return (
    d * 4 +
    (a.rain && p.outside ? 6 : 0) +
    (a.interests.includes(p.type) && !ids.some((i) => byId[i].type === p.type)
      ? -9
      : 0) +
    (ids.some((i) => byId[i].type === p.type) ? 3 : 0) +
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
export function suggest(a: Pref, pool: Place[] = places) {
  pool = pool.slice(0, 120);
  const ids: number[] = [];
  while (ids.length < 6) {
    const options = pool
      .filter((p) => !ids.includes(p.id))
      .map((p) => {
        const row = plan(a, [...ids, p.id]).rows.at(-1)!;
        return {
          p,
          row,
          weight:
            score(p, a, ids) + (row.status === null && !p.outside ? 4 : 0),
        };
      })
      .filter((x) => !x.row.issue)
      .sort((a, b) => a.weight - b.weight);
    if (!options.length) break;
    const best = options[0];
    ids.push(best.p.id);
  }
  return ids;
}
export function isPast(a: Pref) {
  return Date.parse(`${a.date}T${a.time}:00+03:00`) < Date.now();
}
export function decode(s: string): Trip | null {
  try {
    const { a, ids } = JSON.parse(decodeURIComponent(s));
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > 64 ||
      !ids.every((i) => Number.isInteger(i) && byId[i]) ||
      new Set(ids).size !== ids.length ||
      typeof a.start !== "string" ||
      !Object.hasOwn(stations, a.start) ||
      !Object.entries(parse("")).every(([k, v]) => typeof a[k] === typeof v) ||
      !Array.isArray(a.interests) ||
      !a.interests.every((v: string) => types.includes(v)) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time) ||
      !/^\d{4}-\d\d-\d\d$/.test(a.date) ||
      new Date(a.date).toISOString().slice(0, 10) !== a.date ||
      !Number.isInteger(a.hours) ||
      a.hours < 1 ||
      a.hours > 12 ||
      !Number.isInteger(a.budget) ||
      a.budget < 0 ||
      a.budget > 1000000 ||
      !Number.isInteger(a.people) ||
      !["Авто", "Пешком", "Транспорт"].includes(a.mode) ||
      !["Тихо", "Активно", "Любая"].includes(a.mood) ||
      !["Любой", "С детьми", "С друзьями", "Свидание", "Один"].includes(
        a.format,
      ) ||
      a.people < 1 ||
      a.people > 30
    )
      return null;
    return { a, ids };
  } catch {
    return null;
  }
}
