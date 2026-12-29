import { useState, lazy, Suspense, useEffect } from "react";
import {
  Route,
  Heart,
  Compass,
  MapPin,
  CalendarDays,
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
import { places, stations, type Place } from "./data";
import {
  date,
  isPast,
  parse,
  decode,
  plan,
  suggest,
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
const events = [
  [8, "Кино под вечер", 17],
  [30, "Музыка у реки", 19],
  [10, "Театральный вечер", 19],
  [31, "Клубный концерт", 20],
] as const;
const nav = ["Главная", "Места", "Маршрут", "Афиша", "Избранное"],
  icons = [Compass, MapPin, Route, CalendarDays, Heart];
const shared = decode(location.hash.slice(1));
const blank = { a: parse(""), ids: [] as number[] };
function read<T>(key: string, fallback: T): T {
  try {
    const val = JSON.parse(localStorage.getItem("walk:" + key) || "null");
    if (!Array.isArray(val)) return fallback;
    if (key === "likes")
      return val.filter((i) => Number.isInteger(i) && places[i]) as T;
    if (key === "progress")
      return val.filter(
        (x) =>
          Array.isArray(x) &&
          typeof x[0] === "string" &&
          Number.isInteger(x[1]) &&
          x[1] >= 0 &&
          x[1] <= places.length,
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
    [filter, F] = useState<Record<string, string>>({}),
    [removed, undo] = useState<Trip | null>(null),
    [link, showLink] = useState(""),
    [story, S] = useState(-1);
  const [progress, mark] = useState(() =>
      read<[string, number][]>("progress", []),
    ),
    [adjust, setAdjust] = useState(false);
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
  const { a, ids } = trip,
    r = plan(a, ids),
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
    say("");
    undo(null);
    page(n);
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
  const dist = (p: Place) => distance(stations[a.start], p.point);
  const list = places
    .filter(
      (p) =>
        (!filter.type || filter.type === p.type) &&
        (!filter.area || filter.area === p.area) &&
        (!filter.price || p.price <= +filter.price) &&
        (!filter.rating || +p.rating >= +filter.rating) &&
        (!filter.km || dist(p) <= +filter.km) &&
        (!filter.age || p.age <= +filter.age) &&
        (!filter.where || filter.where === (p.outside ? "Улица" : "Внутри")) &&
        (!filter.open || (p.open <= +filter.open && p.close > +filter.open)) &&
        (!filter.kind ||
          {
            Семья: !p.age,
            Свидание: ["Кафе", "Виды", "Парк", "Ресторан"].includes(p.type),
            Друзья: ["Кино", "Бар", "Клуб", "Концерт"].includes(p.type),
          }[filter.kind]) &&
        [p.name, p.metro, p.area, p.type, p.address]
          .join(" ")
          .toLowerCase()
          .includes((filter.text || "").trim().toLowerCase()) &&
        (!filter.fit ||
          ids.includes(p.id) ||
          !plan(a, [...ids, p.id]).rows.at(-1)?.issue),
    )
    .sort((x, y) => score(x, a, []) - score(y, a, []));
  const auto = tab === 1 && !ids.length ? suggest(a, list) : [];
  function cards(arr: Place[]) {
    return (
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {arr.map((p) => {
          const liked = likes.includes(p.id);
          return (
            <article key={p.id}>
              <div className="photo">
                <img alt="" loading="lazy" src={"/photos/" + p.img + ".webp"} />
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
                <small>
                  {p.type} · {p.age}+ · {p.outside ? "Улица" : "Внутри"} · ★{" "}
                  {p.rating}
                </small>
                <h3>{p.name}</h3>
                <p>{p.desc}</p>
                <p>
                  {p.address} · м. {p.metro}
                  <br />
                  {dist(p).toFixed(1)} км от старта · {p.open}:00–{p.close}:00{" "}
                  {p.slots && " · Сеансы: " + p.slots.join(":00, ") + ":00"}
                </p>
                <b>
                  {money(p.price)} · {duration(p.min)}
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
              {t.ids.map((id) => places[id].name).join(" → ")}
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
    const upcoming = events.filter(
      ([, , h]) => !isPast({ ...a, date: date(), time: clock((h - 1) * 60) }),
    );
    const showTomorrow = !upcoming.length;
    const eventDay = date(showTomorrow ? 1 : 0);
    return (
      <>
        <p>
          Демонстрационные данные · {showTomorrow ? "Завтра" : "Сегодня"},{" "}
          {eventDay} · билеты на тестовые события не продаются.
        </p>
        {(showTomorrow ? events : upcoming).map(([id, title, h]) => {
          const p = places[id];
          return (
            <div className="entry" key={id}>
              <b>{h}:00</b>
              <div className="grow">
                <small>
                  {p.type} · {p.age}+ · {money(p.price)}
                </small>
                <h3>{title}</h3>
                {p.name}
              </div>
              <button
                onClick={() => {
                  const next = {
                    ...a,
                    date: eventDay,
                    time: clock((h - 1) * 60),
                    start: p.metro,
                  };
                  update(
                    { a: next, ids: [id, ...ids.filter((i) => i !== id)] },
                    2,
                  );
                }}
              >
                {showTomorrow ? "На завтра" : "Начать с события"}{" "}
                <ArrowUpRight />
              </button>
            </div>
          );
        })}
      </>
    );
  }
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <button className="logo" onClick={() => go(0)}>
            <Route />
            гуляй<span>москва</span>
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
          <small>Демо</small>
        </div>
      </header>
      <main className="wrap">
        {tab === 0 && (
          <>
            <section className="cover">
              <div className="kicker">
                <Footprints /> Городские прогулки
              </div>
              <h1>
                Куда пойти
                <br />
                <em>в Москве?</em>
              </h1>
              <form
                className="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  edit(q);
                }}
              >
                <Search />
                <input
                  aria-label="Опишите прогулку"
                  placeholder="Свидание в центре до 5 000 ₽"
                  value={q}
                  onChange={(e) => query(e.target.value)}
                />
                <button className="lime">
                  Подобрать маршрут <ArrowRight />
                </button>
              </form>
              <div className="row">
                {[
                  "С детьми на ВДНХ",
                  "Бесплатно на 3 часа",
                  "Кино и кафе на Арбате",
                ].map((v) => (
                  <button key={v} onClick={() => edit(v)}>
                    {v}
                  </button>
                ))}
              </div>
            </section>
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
              {types.map((x) => (
                <button key={x} onClick={() => browse(x)}>
                  {x}
                </button>
              ))}
            </div>
            <h2>События в городе</h2>
            {agenda()}
          </>
        )}
        {tab === 5 && (
          <>
            {q && <p>Запрос: «{q}» · разбор по ключевым словам</p>}
            <Planner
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
            <h2>Места · {list.length}</h2>
            <p>
              {a.date} · {a.people} чел. · {a.mode} · {duration(a.hours * 60)}
              {a.interests.length ? " · " + a.interests.join(", ") : ""}
            </p>
            <div className="row">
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
              {!!auto.length && !ids.length && (
                <button
                  className="main"
                  onClick={() => update({ a, ids: auto }, 2)}
                >
                  Автоподбор · {auto.length}
                </button>
              )}
            </div>
            <div className="row my-4">
              <input
                aria-label="Поиск по каталогу"
                placeholder="Название, район или метро"
                value={filter.text || ""}
                onChange={(e) => F({ ...filter, text: e.target.value })}
              />
              <button onClick={() => F({})}>Сбросить всё</button>
            </div>
            <details>
              <summary>
                Фильтры {filter.fit ? "· подходят по времени и бюджету" : ""}
              </summary>
              <div className="fields">
                {[
                  ["type", "Категория", ...types],
                  ["area", "Район", ...new Set(places.map((x) => x.area))],
                  ["price", "До ₽ за человека", "0", "500", "1000", "2000"],
                  ["rating", "Рейтинг от", "4.6", "4.8", "4.9"],
                  ["age", "Возраст до", "0", "12"],
                  ["km", "До старта, км", "1", "2", "5"],
                  ["where", "Где", "Улица", "Внутри"],
                  ["kind", "Формат", "Семья", "Свидание", "Друзья"],
                  [
                    "open",
                    "Открыто в час",
                    ...Array.from({ length: 24 }, (_, i) => String(i)),
                  ],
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
            {!auto.length && !ids.length && !!list.length && (
              <p>
                Для автоподбора измените время или бюджет: ни одно из этих мест
                не подходит.
              </p>
            )}
            {cards(list)}
            {!!ids.length && (
              <div className="tray">
                <b>
                  {ids.length} · {duration(r.total)} · {money(r.cost)}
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
                  {duration(r.total)} · ≈ {r.km.toFixed(1)} км · {money(r.cost)}
                  {r.cost > 0 && a.people > 1 ? " на всех" : ""}
                </h3>
                <p>
                  Без стоимости дороги. Линии на карте условные.{" "}
                  {a.rain ? "Захватите зонт. " : ""}Перед выходом уточните часы
                  работы.
                </p>
                <div className="layout">
                  <div>
                    {r.rows.map(({ p, travel, begin, end, wait, issue }, i) => (
                      <div className="stop" key={p.id}>
                        <small>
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
                          {p.desc} · {money(p.price * a.people)}
                        </p>
                        <div className="row">
                          <a
                            target="_blank"
                            rel="noreferrer"
                            href={
                              "https://yandex.ru/maps/?rtext=" +
                              [
                                i
                                  ? places[ids[i - 1]].point
                                  : stations[a.start],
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
                  <Suspense fallback={<p>Загружаем карту…</p>}>
                    <CityMap start={a.start} ids={ids} />
                  </Suspense>
                </div>
              </>
            )}
          </>
        )}
        {tab === 3 && (
          <>
            <h2>Ближайшие события</h2>
            {agenda()}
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
              cards(places.filter((x) => likes.includes(x.id)))
            ) : (
              <button onClick={() => browse()}>Найти места</button>
            )}
            <h2>История</h2>
            {resumes(history)}
          </>
        )}
        <footer>
          Гуляй Москва · Демонстрационные данные: расписания, цены, рейтинги и
          время в пути приблизительные. Фото — иллюстрации.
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
