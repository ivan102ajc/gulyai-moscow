import { useMemo, useRef, useEffect } from "react";
import { byId } from "./data";
import {
  plan,
  score,
  suggest,
  discoveryPool,
  distance,
  minutes,
  duration,
  money,
  isPast,
  type Pref,
  type Trip,
} from "./planner";
import "./ideas.css";
export function Proposal({ a, open }: { a: Pref; open: (t: Trip) => void }) {
  const ids = useMemo(
    () =>
      !a.date ||
      !a.time ||
      isPast(a) ||
      a.people < 1 ||
      a.hours < 1 ||
      a.hours > 12 ||
      a.people > 30 ||
      a.budget < 0 ||
      a.budget > 1e6 ||
      minutes(a.time) >= 1440
        ? []
        : suggest(
            a,
            discoveryPool(a)
              .map((p) => ({ p, v: score(p, a, []) }))
              .sort((x, y) => x.v - y.v)
              .map((x) => x.p),
          ),
    [a],
  );
  const r = plan(a, ids);
  if (!ids.length)
    return (
      <p>
        Нет готовой прогулки. Попробуйте другое время или выберите места
        вручную.
      </p>
    );
  const missing = a.interests.filter(
    (t) => !r.rows.some((x) => x.p.type === t),
  );
  return (
    <section className="proposal">
      <small>Шуша предлагает · от м. {a.start}</small>
      <h3>
        {duration(r.total)} · ≈ {r.km.toFixed(1)} км ·{" "}
        {r.cost ? "≈ " + money(r.cost) : "Без трат"}
      </h3>
      <ol>
        {r.rows.map(({ p }, i) => (
          <li key={p.id}>
            <b>{i + 1}</b>
            <span>{p.name}</span>
            <small>{p.type}</small>
          </li>
        ))}
      </ol>
      {!!missing.length && <p>Не вошли: {missing.join(", ")}</p>}
      <button
        type="button"
        className="main"
        onClick={(e) => {
          if (e.currentTarget.form?.reportValidity()) open({ a, ids });
        }}
      >
        Открыть прогулку
      </button>
      <small>
        На всех, ориентировочно.{" "}
        {r.rows.some((x) => x.status === null) &&
          "Не все часы работы известны."}
      </small>
    </section>
  );
}
export function Swap({
  trip,
  i,
  close,
  choose,
}: {
  trip: Trip;
  i: number;
  close: () => void;
  choose: (ids: number[]) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const { ids, a } = trip,
    old = byId[ids[i]];
  const options = useMemo(() => {
    const picks = [];
    for (const { p, d } of discoveryPool(a)
      .filter(
        (p) =>
          !ids.includes(p.id) && p.name !== old.name && p.type === old.type,
      )
      .map((p) => ({ p, d: distance(p.point, old.point) }))
      .filter((x) => x.d < 3)
      .sort((x, y) => x.d - y.d)
      .slice(0, 100)) {
      const next = ids.map((n, j) => (j === i ? p.id : n));
      const r = plan(a, next);
      if (r.rows.slice(i).some((x) => x.issue)) continue;
      picks.push({ p, d, next, r });
      if (picks.length === 4) break;
    }
    return picks;
  }, [ids, a, i, old]);
  return (
    <dialog
      className="swap"
      ref={ref}
      onCancel={close}
      aria-label="Замена остановки"
    >
      <button onClick={close}>Назад</button>
      <h3>Вместо «{old.name}»</h3>
      <p>
        {old.type} · до 3 км от этой точки. Время и бюджет всей прогулки
        приблизительные.
      </p>
      {!options.length && <p>Нет подходящей замены в этой категории.</p>}
      {options.map(({ p, d, next, r }) => (
        <button className="alternative" key={p.id} onClick={() => choose(next)}>
          <b>{p.name}</b>
          <span>
            {p.address || p.metro} · ≈ {d.toFixed(1)} км
          </span>
          <small>
            {duration(r.total)} · {money(r.cost)} ·{" "}
            {r.rows[i].status === true ? "Открыто по графику" : "Сверьте часы"}
          </small>
        </button>
      ))}
    </dialog>
  );
}
