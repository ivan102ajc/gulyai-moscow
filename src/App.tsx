import {Quests,quests} from "./Quests";
import { Swap } from "./Ideas";
import Navigator from "./Navigation";
import { useRoads } from "./useRoads";
import "./navigation.css";
import { useState, lazy, Suspense, useEffect } from "react";
import {
  Route,
  Heart,
  Compass,
  MapPin,
  Cat as CatIcon,
  Moon,
  Sun,
  LocateFixed,
  ArrowUpRight,
  ArrowRight,
  Search,
  SlidersHorizontal,
  Share2,
  Shuffle,
  ChevronUp,
  X,
  Footprints,
  Bookmark,
  Clock3,
} from "lucide-react";
import { Cat, Skyline } from "./Shusha";
import { useMemo, useCallback } from "react";
import { available, nextStop, minutes } from "./planner";
import {
  scarves,
  legacy,
  places,
  stations,
  normalize,
  byId,
  nearest,
  stamp,
  type Point,
  type Place,
} from "./data";
import {
  date,
  isPast,
  parse,
  decode,
  plan,
  suggest,
  discoveryPool,
  clock,
  duration,
  distance,
  money,
  types,
  score,
  type Trip,
} from "./planner";
import { Planner, Choice } from "./Preferences";
import "./App.css";
const CityMap = lazy(() => import("./Map"));
const stories = [
  [
    "Огни у реки",
    "От Красной площади до Парящего моста",
    1,
    [0, 1, 2, 3],
    "Охотный Ряд",
    "18:00",
  ],
  [
    "Кофе и старый Арбат",
    "Кофе на Никитской и прогулка до театра",
    6,
    [12, 11, 9, 10],
    "Арбатская",
    "16:00",
  ],
  [
    "Искусство на острове",
    "Из Третьяковки по мостам в ГЭС-2",
    5,
    [24, 25, 26, 27],
    "Третьяковская",
    "12:00",
  ],
  [
    "Космос рядом",
    "От ракеты до павильонов ВДНХ",
    3,
    [19, 14, 15, 16, 17],
    "ВДНХ",
    "11:00",
  ],
] as const;
const nav = ["Главная", "Места", "Маршрут", "Шуша", "Избранное"],
  icons = [Compass, MapPin, Route, CatIcon, Heart];
const districts = [
  ...new Set(places.map((x) => x.area).filter(Boolean)),
].sort();
const secrets = places.filter((p) =>
  ["Виды", "Парк", "Усадьба", "Арт-объект"].includes(p.type),
);
const secret =
  secrets[Math.floor(Date.parse(date()) / 86400000) % secrets.length];
function setting(k: string) {
  try {
    return localStorage.getItem("walk:" + k) || "";
  } catch {
    return "";
  }
}
const shared = decode(location.hash.slice(1));
const blank = { a: parse(""), ids: [] as number[] };
function read<T>(key: string, fallback: T): T {
  try {
    const val = JSON.parse(localStorage.getItem("walk:" + key) || "null");
    if (!Array.isArray(val)) return fallback;
    if (key === "likes")
      return val.filter((i) => Number.isInteger(i) && byId[i]) as T;
    if (key === "progress")
      return val.filter(
        (x) =>
          Array.isArray(x) &&
          typeof x[0] === "string" &&
          Number.isInteger(x[1]) &&
          x[1] >= 0 &&
          x[1] <= 64,
      ) as T;
    return val.filter((x) =>
      decode(
        encodeURIComponent(
          JSON.stringify(
            key === "draft" && x?.ids?.length === 0 ? { a: x.a, ids: [0] } : x,
          ),
        ),
      ),
    ) as T;
  } catch {
    return fallback;
  }
}
function App() {
  const [swap, setSwap] = useState<number | null>(null),
    [prior, setPrior] = useState<Trip | null>(null);
  const [tab, page] = useState(shared ? 2 : 0),
    [q, query] = useState(""),
    [trip, change] = useState<Trip>(
      () => shared || read<Trip[]>("draft", [])[0] || blank,
    ),
    [draft, set] = useState(trip.a),
    [likes, like] = useState(() => read<number[]>("likes", [])),
    [saved, save] = useState(() => read<Trip[]>("saved", [])),
    [history, record] = useState(() => read<Trip[]>("history", [])),
    [msg, say] = useState(
      location.hash && !shared
        ? "Ссылка на маршрут повреждена. Попросите новую."
        : "",
    ),
    [filter, setFilter] = useState<Record<string, string>>({}),
    [removed, undo] = useState<Trip | null>(null),
    [link, showLink] = useState(""),
    [story, S] = useState(-1);
  const [progress, mark] = useState(() =>
      read<[string, number][]>("progress", []),
    ),
    [adjust, setAdjust] = useState(false);
  const [geo, setGeo] = useState<Point | null>(null),
    [map, setMap] = useState(false),
    [selected, select] = useState<number | null>(null),
    [count, setCount] = useState(24),
    [scarf, dress] = useState(
      setting("scarf").replaceAll('"', "") || "Мандарин",
    ),
    [night, theme] = useState(() =>
      setting("night")
        ? setting("night") === "true"
        : matchMedia("(prefers-color-scheme: dark)").matches,
    ),
    [weather, forecast] = useState(""),
    [secretOpen, reveal] = useState(false),
    [locating, locate] = useState(false),
    [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    document.body.classList.toggle("night", night);
  }, [night]);
  useEffect(() => {
    const ac = new AbortController();
    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=55.75&longitude=37.62&current=temperature_2m,precipitation&timezone=Europe%2FMoscow",
      { signal: ac.signal },
    )
      .then((r) => r.json())
      .then(({ current: c }) => {
        if (
          Number.isFinite(c.temperature_2m) &&
          Math.abs(Date.parse(c.time + ":00+03:00") - Date.now()) < 7200000
        )
          forecast(
            Math.round(c.temperature_2m) +
              "°C" +
              (c.precipitation ? " · осадки" : ""),
          );
      })
      .catch(() => {});
    return () => ac.abort();
  }, []);
  function nearby() {
    if (!navigator.geolocation) {
      say("Выберите станцию метро в параметрах");
      return;
    }
    locate(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        locate(false);
        const pt: Point = [coords.latitude, coords.longitude];
        const station = nearest(pt);
        if (distance(stations[station], pt) > 70) {
          say("Вы далеко от Москвы. Выберите метро вручную");
          return;
        }
        browse();
        setGeo(pt);
      },
      () => {
        locate(false);
        say("Нет геопозиции. Выберите станцию метро в параметрах.");
      },
      { timeout: 9000, maximumAge: 60000 },
    );
  }
  const cat = (
    <Cat
      color={scarves[scarf] || scarves.Мандарин}
      pet={() => say("Мур-р-р! Ещё за ушком…")}
    />
  );
  const pickMarker = useCallback((id: number) => select(id), []);
  const key = JSON.stringify(trip),
    step = Math.min(
      trip.ids.length,
      progress.find((x) => x[0] === key)?.[1] || 0,
    );
  function advance(i: number, target = key) {
    const next: [string, number][] = [
      [target, i],
      ...progress.filter((x) => x[0] !== target).slice(0, 39),
    ];
    mark(next);
    store("progress", next);
  }
  const { roads, retry } = useRoads(trip, tab === 2);
  const { a, ids } = trip,
    r = plan(a, ids, roads),
    same = (t: Trip) => JSON.stringify(t) === JSON.stringify(trip),
    kept = saved.some(same);
  useEffect(() => {
    const id = setTimeout(() => say(""), 3200);
    return () => clearTimeout(id);
  }, [msg]);
  useEffect(() => {
    const reload = () => location.reload();
    window.addEventListener("hashchange", reload);
    return () => window.removeEventListener("hashchange", reload);
  }, []);
  function store(key: string, x: unknown) {
    try {
      localStorage.setItem("walk:" + key, JSON.stringify(x));
      return true;
    } catch {
      say("Нет доступа к памяти браузера. Изменения только до перезагрузки.");
      return false;
    }
  }
  function go(n: number, t = trip) {
    if (location.hash) {
      store("draft", [t]);
      window.history.replaceState(null, "", location.pathname);
    }
    setPrior(null);
    say("");
    undo(null);
    page(n);
    setGeo(null);
    setMap(false);
    select(null);
    setCount(24);
    showLink("");
    window.scrollTo(0, 0);
    if (n === 2 && t.ids.length) {
      const h = [
        t,
        ...(ids.length && !same(t) ? [trip] : []),
        ...history.filter(
          (x) =>
            JSON.stringify(x) !== JSON.stringify(t) && !(ids.length && same(x)),
        ),
      ].slice(0, 12);
      record(h);
      store("history", h);
    }
  }
  function update(t: Trip, n?: number) {
    if (n === undefined && ids.length && t.ids.length) {
      // Only the uninterrupted visited prefix can be marked complete after editing.
      const seen = new Set(ids.slice(0, step));
      const firstNew = t.ids.findIndex((id) => !seen.has(id));
      advance(firstNew < 0 ? t.ids.length : firstNew, JSON.stringify(t));
    }
    setPrior(null);
    change(t);
    if (location.hash) window.history.replaceState(null, "", location.pathname);
    if (
      ids.length &&
      n !== 2 &&
      !same(t) &&
      (n !== undefined || !t.ids.length)
    ) {
      const previous = [trip, ...history.filter((x) => !same(x))].slice(0, 12);
      record(previous);
      store("history", previous);
    }
    store("draft", [t]);
    showLink("");
    if (n !== undefined) go(n, t);
  }
  function edit(x: string) {
    setAdjust(false);
    query(x);
    set(parse(x));
    go(5);
  }
  function browse(cat = "") {
    F({ type: cat });
    go(1);
  }
  function toggle(p: Place) {
    if (!ids.includes(p.id) && ids.length >= 64) {
      say("До 64 остановок в одной прогулке");
      return;
    }
    const has = ids.includes(p.id);
    update({ a, ids: has ? ids.filter((i) => i !== p.id) : [...ids, p.id] });
    say(has ? "Точка убрана" : p.name + " · добавлено");
  }
  function open(i: number) {
    const [, , , points, start, time] = stories[i];
    S(i);
    update(
      { ids: [...points], a: { ...parse("завтра"), start, time, hours: 7 } },
      2,
    );
  }
  const origin = geo || stations[a.start];
  const dist = (p: Place) => distance(origin, p.point);
  const current = new Date(now + 10800000).toISOString();
  const visited = useMemo(()=>{const visited = new Set<number>();
  for (const [raw, n] of progress) {
    try {
      const t = JSON.parse(raw);
      t.ids.slice(0, n).forEach((i: number) => {
        if (byId[i]) visited.add(i);
      });
    } catch {
      continue;
    }
  }
 return visited},[progress]);
  const quest=quests.find(q=>q.name===filter.quest);
  const list = useMemo(() => {
    if (tab !== 1) return [];
    const words = normalize(filter.text || "").split(" ");
    const focus = geo || stations[a.start];
    const hour = +current.slice(11, 13) * 60 + +current.slice(14, 16);
    const exact = words.join(" ");
    const base = plan(a, ids);
    const pool =
      words.join("").length >= 3
        ? [
            ...places,
            ...legacy.filter(
              (x) =>
                [1, 9, 11, 14, 15, 16, 25, 27].includes(x.id) &&
                normalize(x.name).includes(normalize(filter.text)),
            ),
          ]
        : discoveryPool(a);
    return pool
      .filter(
        (p) =>
          (!filter.fresh||!visited.has(p.id)) && (!quest?.types.length||quest.types.includes(p.type)) &&
          (!filter.type || filter.type === p.type) &&
          (!filter.area || filter.area === p.area) &&
          (!filter.price || p.price <= +filter.price) &&
          (!filter.chair || p.chair === "yes") &&
          (!filter.site || !!p.site) &&
          (!filter.km || distance(focus, p.point) <= +filter.km) &&
          (!filter.where ||
            filter.where === (p.outside ? "Улица" : "Внутри")) &&
          (!filter.kind ||
            {
              Семья: !p.age,
              Свидание: ["Кафе", "Виды", "Парк", "Ресторан"].includes(p.type),
              Друзья: ["Кино", "Бар", "Клуб", "Концерт"].includes(p.type),
            }[filter.kind]) &&
          words.every((x) => p.search.includes(x)) &&
          (!filter.open ||
            available(p.hours, current.slice(0, 10), hour) === true),
      )
      .map((p) => ({
        p,
        rank:
          (exact && normalize(p.name) === exact ? -1000 : 0) +
          (geo ? distance(focus, p.point) : score(p, a, [])),
      }))
      .sort((x, y) => x.rank - y.rank)
      .filter(
        ({ p }) =>
          !filter.fit ||
          ids.includes(p.id) ||
          !nextStop(
            a,
            p,
            base.rows.at(-1)?.p.point || stations[a.start],
            minutes(a.time) + base.total,
            base.cost,
          ).issue,
      )
      .map((x) => x.p);
  }, [tab, a, ids, filter, geo, current,visited,quest]);
  function F(value: Record<string, string>) {
    setCount(24);
    select(null);
    setFilter(value);
  }
  const auto = useMemo(() => {
    if (tab !== 1 || ids.length || geo) return [];
    const named =
      filter.text &&
      list.filter((p) => normalize(p.name) === normalize(filter.text));
    return suggest(a, named && named.length ? named : list);
  }, [a, ids, tab, list, geo, filter.text]);
  function links(p: Place) {
    return (
      <div className="row links">
        <a
          href={
            "https://yandex.ru/maps/?text=" +
            encodeURIComponent(p.name + " " + p.point.join(",")) +
            "&ll=" +
            [p.point[1], p.point[0]].join(",") +
            "&z=17&pt=" +
            [p.point[1], p.point[0]].join(",")
          }
          target="_blank"
          rel="noreferrer"
        >
          На Яндекс Картах ↗
        </a>
        {p.site && (
          <a href={p.site} target="_blank" rel="noreferrer">
            Сайт ↗
          </a>
        )}
        {p.source && (
          <a href={p.source} target="_blank" rel="noreferrer">
            OSM ↗
          </a>
        )}
      </div>
    );
  }
  function cards(arr: Place[]) {
    return (
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {arr.map((p) => {
          const liked = likes.includes(p.id);
          return (
            <article key={p.id}>
              <div className={"placehead tone" + (p.id % 4)}>
                <span>
                  {p.type}
                  {visited.has(p.id) ? " · ✓ были здесь" : ""}
                </span>
                <button
                  aria-label={"Избранное: " + p.name}
                  aria-pressed={liked}
                  onClick={() => {
                    const l = liked
                      ? likes.filter((i) => i !== p.id)
                      : [...likes, p.id];
                    like(l);
                    store("likes", l);
                  }}
                >
                  <Heart fill={liked ? "currentColor" : "none"} />
                </button>
              </div>
              <div className="body">
                <h3>{p.name}</h3>
                <p>
                  {p.address || p.area || "Москва"}
                  <br />
                  Ближайшее метро: {p.metro} · ≈ {dist(p).toFixed(1)} км{" "}
                  {geo ? "от вас" : "от старта"}
                </p>
                <small>
                  {p.hours
                    ? available(
                        p.hours,
                        current.slice(0, 10),
                        Number(current.slice(11, 13)) * 60 +
                          Number(current.slice(14, 16)),
                      ) === true
                      ? "Открыто по графику"
                      : available(
                            p.hours,
                            current.slice(0, 10),
                            Number(current.slice(11, 13)) * 60 +
                              Number(current.slice(14, 16)),
                          ) === false
                        ? "Закрыто по графику"
                        : "Сверьте график"
                    : "Часы не указаны"}
                </small>
                <p>
                  {p.hours || "Уточните перед визитом"}
                  {p.chair === "yes" ? " · ♿" : ""}
                </p>
                {links(p)}
                <b>
                  {p.fee === "no"
                    ? "Вход свободный"
                    : p.price
                      ? "Запас ≈ " + money(p.price)
                      : "Без плановых трат"}{" "}
                  · {duration(p.min)}
                </b>
                <button
                  aria-pressed={ids.includes(p.id)}
                  onClick={() => toggle(p)}
                >
                  {ids.includes(p.id)
                    ? "Убрать из маршрута"
                    : "Добавить в маршрут"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    );
  }
  function resumes(items: Trip[], remove = false) {
    return items.length ? (
      items.map((t, i) => (
        <div className="entry" key={i}>
          <button className="resume" onClick={() => update(t, 2)}>
            <span>
              {t.ids.map((id) => byId[id].name).join(" → ")}
              <small>
                {t.a.date} · {t.a.time} · {duration(plan(t.a, t.ids).total)}
              </small>
            </span>
            <ArrowUpRight />
          </button>
          {remove && (
            <button
              aria-label="Удалить маршрут"
              onClick={() => {
                undo(t);
                const s = saved.filter((_, k) => k !== i);
                save(s);
                store("saved", s);
              }}
            >
              <X />
            </button>
          )}
        </div>
      ))
    ) : (
      <p>Здесь пока пусто.</p>
    );
  }
  function agenda() {
    return (
      <div className="row">
        <a href="https://www.afisha.ru/msk/" target="_blank" rel="noreferrer">
          Афиша Москвы ↗
        </a>
        <a
          href="https://afisha.yandex.ru/moscow"
          target="_blank"
          rel="noreferrer"
        >
          Яндекс Афиша ↗
        </a>
      </div>
    );
  }
  function moods() {
    return (
      <div className="row moods">
        {[
          ["На свидание", "Свидание кафе и виды"],
          ["За кофе", "Кафе"],
          ["С детьми", "С детьми парк"],
          ["За тишиной", "Тихо сад парк"],
          ["Без трат", "Бесплатно парк"],
          ["За искусством", "Галерея музей"],
        ].map(([label, ask]) => (
          <button key={ask} onClick={() => edit(ask)}>
            {label}
          </button>
        ))}
      </div>
    );
  }
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <button className="logo" onClick={() => go(0)}>
            <img width="40" alt="" src="/walk.svg" />
            Шуша<span>· Москва</span>
          </button>
          <nav>
            {nav.map((v, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={v}
                  aria-label={v}
                  aria-pressed={tab === i}
                  onClick={() => (i === 1 ? browse() : go(i))}
                >
                  <Icon />
                  {v}
                  {i === 2 && !!ids.length && <sup>{ids.length}</sup>}
                </button>
              );
            })}
          </nav>
          <button
            className="theme"
            aria-label="Сменить тему"
            onClick={() => {
              theme(!night);
              store("night", !night);
            }}
          >
            {night ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      <main className="wrap">
        {tab === 0 && (
          <>
            {step < ids.length && (
              <div className="resumeNow">
                <div>
                  <small>
                    {step ? `Пройдено ${step} из ${ids.length}` : "Ваш маршрут"}{" "}
                    · {a.date}
                  </small>
                  <br />
                  <b>Дальше · {byId[ids[step]].name}</b>
                </div>
                <button className="main" onClick={() => go(2)}>
                  Продолжить прогулку
                </button>
              </div>
            )}
            <section className="cover">
              <Skyline />
              {cat}
              <div className="kicker">
                <Footprints /> Город в лапках {weather && " · " + weather}
              </div>
              <h1>
                Ну что, куда
                <br />
                <em>гуляем?</em>
              </h1>
              <form
                className="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  const text = normalize(q);
                  if (
                    text.length > 2 &&
                    [...places, ...legacy].some(
                      (p) => normalize(p.name) === text,
                    )
                  ) {
                    F({ text: q });
                    go(1);
                  } else edit(q);
                }}
              >
                <Search />
                <input
                  aria-label="Опишите прогулку"
                  placeholder="Кофе и парк на Арбате…"
                  value={q}
                  onChange={(e) => query(e.target.value)}
                />
                <button className="lime">
                  Подобрать маршрут <ArrowRight />
                </button>
              </form>
              <div className="row">
                <button disabled={locating} onClick={nearby}>
                  <LocateFixed />
                  {locating ? "Ищу…" : "Рядом со мной"}
                </button>
                <button onClick={() => go(3)}>Секрет Шуши ↗</button>
                <button onClick={() => browse()}>
                  Все места · {places.length.toLocaleString("ru")}
                </button>
              </div>
            </section>
            <div className="heading">
              <h2>Какое настроение?</h2>
            </div>
            {moods()}
            {ids.length > 0 && <div className="mt-5">{resumes([trip])}</div>}
            <div className="heading">
              <h2>Готовые прогулки</h2>
              <button
                onClick={() =>
                  open(
                    (story +
                      1 +
                      Math.floor(
                        Math.random() * (stories.length - (story < 0 ? 0 : 1)),
                      )) %
                      stories.length,
                  )
                }
              >
                <Shuffle />
                Удиви меня
              </button>
            </div>
            <div className="stories">
              {stories.map(([title, desc, img, points, start, time], i) => (
                <button className="story" key={title} onClick={() => open(i)}>
                  <img alt="" src={"/photos/" + img + ".webp"} />
                  <span>
                    <Clock3 />
                    {duration(
                      plan({ ...a, start, time, mode: "Пешком" }, [...points])
                        .total,
                    )}
                  </span>
                  <ArrowUpRight />
                  <div>
                    <small>
                      {start} · {points.length}{" "}
                      {points.length === 5 ? "мест" : "места"}
                    </small>
                    <h3>{title}</h3>
                    {desc}
                  </div>
                </button>
              ))}
            </div>
            <h2>Места по интересам</h2>
            <div className="row">
              {types
                .filter((x) => places.some((p) => p.type === x))
                .slice(0, 12)
                .map((x) => (
                  <button key={x} onClick={() => browse(x)}>
                    {x}
                  </button>
                ))}
            </div>
            <button className="main mt-4" onClick={() => browse()}>
              Все категории
            </button>
            <h2>Билеты и события</h2>
            {agenda()}
          </>
        )}
        {tab === 5 && (
          <>
            {q && <p>Запрос: «{q}» · разбор по ключевым словам</p>}
            <Planner
              open={(t) => {
                F({ fit: "1" });
                update(t, 2);
              }}
              adjusting={adjust && !!ids.length}
              a={draft}
              set={set}
              submit={() => {
                F({ fit: "1" });
                update(
                  { a: draft, ids: adjust ? ids : [] },
                  adjust && ids.length ? 2 : 1,
                );
              }}
            />
          </>
        )}
        {tab === 1 && (
          <>
            <h2>Места · {list.length.toLocaleString("ru")}</h2>{quest&&<button onClick={()=>F({...filter,quest:""})}>{quest.name} <X/></button>}
            <div className="compactTools">
              <button onClick={geo ? () => setGeo(null) : nearby}>
                <LocateFixed />
                {geo ? "Убрать геопозицию" : "Рядом со мной"}
              </button>
              <button
                aria-pressed={!!filter.open}
                onClick={() => F({ ...filter, open: filter.open ? "" : "1" })}
              >
                Открыто сейчас
              </button>
              <button
                disabled={!list.length && !map}
                onClick={() => {
                  setMap(!map);
                  select(null);
                }}
              >
                {map ? "Списком" : "На карте"}
              </button>
              {!geo && !!auto.length && !ids.length && (
                <button
                  className="main"
                  onClick={() => update({ a, ids: auto }, 2)}
                >
                  Автоподбор · {auto.length}
                </button>
              )}
            </div>
            {geo && (
              <p>
                Сортировка от вас. Маршрут начинается у метро {a.start}.{" "}
                <button
                  onClick={() => {
                    update({ a: { ...a, start: nearest(geo) }, ids });
                    setGeo(null);
                  }}
                >
                  Начать от ближайшего метро · {nearest(geo)}
                </button>
              </p>
            )}
            <details className="compactNote" hidden={!!geo}>
              <summary>
                Параметры · {a.start} · {a.time}
              </summary>
              <p>
                {a.date} · {a.people} чел. · {a.mode} · {duration(a.hours * 60)}
                {a.interests.length ? " · " + a.interests.join(", ") : ""}
              </p>
              <div className={geo ? "hidden" : "row"}>
                <button
                  onClick={() => {
                    setAdjust(true);
                    set(a);
                    query("");
                    go(5);
                  }}
                >
                  <SlidersHorizontal />
                  {a.start} · {a.time} · {money(a.budget)}
                </button>
              </div>
            </details>
            <div className="row finder">
              <input
                aria-label="Поиск по каталогу"
                placeholder="Название, район или метро"
                value={filter.text || ""}
                onChange={(e) => F({ ...filter, text: e.target.value })}
              />
              {Object.values(filter).some(Boolean) && (
                <button onClick={() => F({})}>Сбросить всё</button>
              )}
            </div>
            <details>
              <summary>
                Фильтры {filter.fit ? "· подходят по времени и бюджету" : ""}
              </summary>
              <button aria-pressed={!!filter.fresh} onClick={()=>F({...filter,fresh:filter.fresh?'':'1'})}>Только непосещённые</button><div className="fields">
                {[
                  ["type", "Категория", ...types],
                  ["area", "Район", ...districts],
                  [
                    "price",
                    "План на человека, ₽ до",
                    "0",
                    "500",
                    "1000",
                    "2000",
                  ],
                  ["site", "Есть сайт", "Да"],
                  ["chair", "Доступно на коляске", "Да"],
                  ["km", "До старта, км", "1", "2", "5"],
                  ["where", "Где", "Улица", "Внутри"],
                  ["kind", "Формат", "Семья", "Свидание", "Друзья"],
                ].map(([k, title, ...vals]) => (
                  <Choice
                    key={k}
                    title={title}
                    value={filter[k] || "Все"}
                    list={["Все", ...vals]}
                    set={(v) => F({ ...filter, [k]: v === "Все" ? "" : v })}
                  />
                ))}
              </div>
            </details>
            {!list.length && (
              <p>Нет подходящих мест. Расширьте бюджет или сбросьте фильтры.</p>
            )}
            {!geo && !auto.length && !ids.length && !!list.length && (
              <p>
                Для автоподбора измените время или бюджет: ни одно из этих мест
                не подходит.
              </p>
            )}
            <p className="compactNote">
              Цены ≈ ·{" "}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
              >
                © OpenStreetMap
              </a>{" "}
              · {stamp}
            </p>
            {map && !!list.length ? (
              <>
                <p>
                  Ближайшие результаты: {Math.min(50, list.length)}. Нажмите на
                  метку, затем на название.
                </p>
                <Suspense fallback={<p>Загружаем карту…</p>}>
                  <CityMap
                    start={geo ? nearest(geo) : a.start}
                    ids={list.slice(0, 50).map((p) => p.id)}
                    explore
                    choose={pickMarker}
                  />
                </Suspense>
                {selected &&
                  list.some((p) => p.id === selected) &&
                  cards([byId[selected]])}
              </>
            ) : (
              <>
                {cards(list.slice(0, count))}
                {list.length > count && (
                  <button
                    className="main mt-5"
                    onClick={() => setCount(count + 24)}
                  >
                    Показать ещё
                  </button>
                )}
              </>
            )}
            {!!ids.length && (
              <div className="tray">
                <b>
                  {ids.length} · {duration(r.total)} ·{" "}
                  {r.cost ? "≈ " + money(r.cost) : "Без плановых трат"}
                </b>
                <button className="lime" onClick={() => go(2)}>
                  Открыть маршрут
                </button>
              </div>
            )}
          </>
        )}
        {tab === 2 && (
          <>
            <h2>Моя прогулка</h2>
            {swap !== null && (
              <Swap
                i={swap}
                trip={trip}
                close={() => setSwap(null)}
                choose={(next) => {
                  update({ a, ids: next });
                  setPrior(trip);
                  setSwap(null);
                  say("Остановка заменена");
                }}
              />
            )}
            {!!ids.length && isPast(a) && (
              <div className="entry">
                Время старта прошло.
                <button
                  onClick={() => update({ a: { ...a, date: date(1) }, ids }, 2)}
                >
                  Перенести на завтра
                </button>
              </div>
            )}
            {r.rows.some((x) => x.issue) && (
              <p role="alert">
                Проверьте маршрут:{" "}
                {r.rows
                  .filter((x) => x.issue)
                  .map((x) => x.p.name + " — " + x.issue.toLowerCase())
                  .join("; ")}
                .
              </p>
            )}
            <p>
              {a.date} · {a.time} · м. {a.start} · {a.mode} · {a.people} чел.
            </p>
            {!!ids.length && (
              <div className="live">
                <div className="grow">
                  <small>
                    {step < ids.length
                      ? `Следующая точка · ${step + 1} из ${ids.length}`
                      : "Все точки пройдены"}
                  </small>
                  <h3>{r.rows[step]?.p.name || "Прогулка завершена!"}</h3>
                  <progress max={ids.length} value={step} />
                </div>
                <div className="row">
                  {step > 0 && (
                    <button onClick={() => advance(step - 1)}>Назад</button>
                  )}
                  <button
                    className="lime"
                    onClick={() => advance(step === ids.length ? 0 : step + 1)}
                  >
                    {step === ids.length ? "Пройти заново" : "Я на месте"}
                  </button>
                </div>
              </div>
            )}
            {!!ids.length && (
              <Navigator
                key={key + ":" + step}
                trip={trip}
                step={step}
                retry={retry}
                roads={roads}
                advance={advance}
              />
            )}
            <div className="row my-4">
              <button
                onClick={() => {
                  setAdjust(true);
                  set(a);
                  query("");
                  go(5);
                }}
              >
                Изменить параметры
              </button>
              <button onClick={() => browse()}>Изменить маршрут</button>
              {!!ids.length && (
                <>
                  <button
                    className="main"
                    onClick={() => {
                      const s = kept
                        ? saved.filter((t) => !same(t))
                        : [trip, ...saved];
                      save(s);
                      if (store("saved", s))
                        say(
                          kept
                            ? "Убрано из избранного"
                            : "Сохранено в этом браузере",
                        );
                    }}
                  >
                    <Bookmark />
                    {kept ? "Убрать из избранного" : "Сохранить"}
                  </button>
                  <button
                    onClick={async () => {
                      const url =
                        location.origin +
                        "/#" +
                        encodeURIComponent(JSON.stringify(trip));
                      try {
                        if (navigator.share) await navigator.share({ url });
                        else {
                          await navigator.clipboard.writeText(url);
                          say("Ссылка скопирована");
                        }
                      } catch {
                        showLink(url);
                      }
                    }}
                  >
                    <Share2 />
                    Поделиться
                  </button>
                </>
              )}
            </div>
            {link && (
              <input readOnly value={link} onFocus={(e) => e.target.select()} />
            )}
            {!ids.length ? (
              <button className="main" onClick={() => edit("")}>
                Подобрать маршрут
              </button>
            ) : (
              <>
                <h3>
                  {duration(r.total)} · ≈ {r.km.toFixed(1)} км ·{" "}
                  {r.cost ? "≈ " + money(r.cost) : "Без плановых трат"}
                  {r.cost > 0 && a.people > 1 ? " на всех" : ""}
                </h3>
                <p>
                  Сумма — примерный запас по категориям, не стоимость билетов.
                  Время в пути приблизительное. «Как добраться» открывает Яндекс
                  Карты. {a.rain ? "Захватите зонт. " : ""}Перед выходом
                  уточните часы работы.
                </p>
                <div className="itinerary">
                  <div>
                    {r.rows.map(({ p, travel, begin, end, wait, issue }, i) => (
                      <div className="stop" key={p.id}>
                        <small>
                          {roads?.[i]
                            ? `${Math.round(roads[i]!.meters)} м по дорожкам · `
                            : "Оценка · "}
                          В пути {travel} мин{" "}
                          {wait > 0 && " · ожидание " + duration(wait)}
                        </small>
                        <b>
                          {clock(begin)} – {clock(end)}
                          {end >= 1440 &&
                            ` (+${Math.floor(end / 1440)} дн.)`} ·{" "}
                          {duration(p.min)}
                        </b>
                        <h3>
                          {i < step ? "✓ " : ""}
                          {i + 1}. {p.name}
                        </h3>
                        {issue && <strong>{issue}</strong>}
                        <p>
                          {p.desc || p.address || p.area} ·{" "}
                          {p.price
                            ? "Заложите ≈ " + money(p.price * a.people)
                            : "Без плановых трат"}
                          <br />
                          {p.hours || "Часы не указаны"}
                        </p>
                        {links(p)}
                        <div className="row">
                          {i >= step && (
                            <button onClick={() => setSwap(i)}>Заменить</button>
                          )}
                          {prior && prior.ids[i] !== p.id && i >= step && (
                            <button onClick={() => update(prior)}>
                              Отменить замену
                            </button>
                          )}
                          <a
                            target="_blank"
                            rel="noreferrer"
                            href={
                              "https://yandex.ru/maps/?rtext=" +
                              [
                                i ? byId[ids[i - 1]].point : stations[a.start],
                                p.point,
                              ].join("~") +
                              "&rtt=" +
                              (a.mode === "Авто"
                                ? "auto"
                                : a.mode === "Пешком"
                                  ? "pd"
                                  : "mt")
                            }
                          >
                            Как добраться <ArrowUpRight />
                          </a>
                          {i > 0 && (
                            <button
                              aria-label="Выше"
                              onClick={() => {
                                const n = [...ids];
                                n.splice(i - 1, 0, ...n.splice(i, 1));
                                update({ a, ids: n });
                              }}
                            >
                              <ChevronUp />
                            </button>
                          )}
                          <button aria-label="Убрать" onClick={() => toggle(p)}>
                            <X />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </>
        )}
        {tab === 3 && (
          <>
            <h2>Уголок Шуши</h2>
            <section className="den">
              {cat}
              <div>
                <h3>Выбери мне шарфик</h3>
                <div className="row">
                  {Object.keys(scarves).map((k) => (
                    <button
                      key={k}
                      aria-pressed={scarf === k}
                      onClick={() => {
                        dress(k);
                        store("scarf", k);
                      }}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <p>
                  Посещено мест: {visited.size} · Районов:{" "}
                  {
                    new Set(
                      [...visited].map((i) => byId[i].area).filter(Boolean),
                    ).size
                  }
                </p>
                <button className="main" onClick={() => edit("")}>
                  Подобрать маршрут
                </button>
              </div>
            </section>
            <Quests visited={visited} browse={name=>{F({quest:name,fresh:"1"});go(1)}}/>
<h2>Секрет дня</h2>
            {secretOpen ? (
              cards([secret])
            ) : (
              <button className="gift" onClick={() => reveal(true)}>
                Ш-ш-ш… Открыть моё место на сегодня <ArrowUpRight />
              </button>
            )}
            <h2>Афиша Москвы</h2>
            {agenda()}
            {visited.size > 0 && (
              <>
                <h2>Дневник прогулок</h2>
                {cards([...visited].map((i) => byId[i]))}
              </>
            )}
          </>
        )}
        {tab === 4 && (
          <>
            <h2>Избранное</h2>
            <p>
              Хранится в этом браузере. Чтобы открыть маршрут на другом
              устройстве, отправьте ссылку.
            </p>
            {resumes(saved, true)}
            {removed && (
              <div className="entry" role="status">
                Маршрут удалён
                <button
                  onClick={() => {
                    const s = [removed, ...saved];
                    save(s);
                    store("saved", s);
                    say("");
                    undo(null);
                  }}
                >
                  Отменить
                </button>
              </div>
            )}
            <h2>Любимые места</h2>
            {likes.length ? (
              cards(likes.map((id) => byId[id]))
            ) : (
              <button onClick={() => browse()}>Найти места</button>
            )}
            <h2>История</h2>
            {resumes(history)}
          </>
        )}
        <footer>
          Гуляй Москва · Шуша ·{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © OpenStreetMap contributors · ODbL
          </a>{" "}
          ·{" "}
          <a href="/moscow.json" download>
            Каталог {stamp}
          </a>{" "}
          ·{" "}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Погода: Open-Meteo
          </a>
          . Часы и доступность уточняйте у площадки. Обложки прогулок
          иллюстративные.
        </footer>
      </main>
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  );
}
export default App;