import { Proposal } from "./Ideas";
import type { Trip } from "./planner";
import { Check } from "lucide-react";
import { stations } from "./data";
import { isPast, date, types, type Pref } from "./planner";
export function Choice({
  title,
  list,
  value,
  set,
}: {
  title: string;
  list: string[];
  value: string;
  set: (x: string) => void;
}) {
  return (
    <label>
      {title}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {list.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
export function Planner({
  a,
  set,
  submit,
  adjusting,
  open,
}: {
  adjusting: boolean;
  open: (t: Trip) => void;
  a: Pref;
  set: (a: Pref) => void;
  submit: () => void;
}) {
  function pick(key: keyof Pref, title: string, list: string[]) {
    return (
      <Choice
        title={title}
        list={list}
        value={String(a[key])}
        set={(x) => set({ ...a, [key]: x })}
      />
    );
  }
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        if (!isPast(a)) submit();
      }}
    >
      <h2>Планы на прогулку</h2>
      {!adjusting && <Proposal a={a} open={open} />}
      <p>
        Проверьте параметры. Время московское. Бюджет на всех: расходы оцениваем
        по категории, цены площадок могут отличаться.
      </p>
      <div className="fields">
        {pick("start", "Начало у метро", Object.keys(stations).sort())}
        {(["date", "time", "hours", "budget", "people"] as const).map(
          (k, i) => (
            <label key={k}>
              {["Дата", "Начало", "Часов", "Бюджет, ₽", "Человек"][i]}
              <input
                required
                type={i < 2 ? k : "number"}
                value={a[k]}
                min={[date(), "00:00", 1, 0, 1][i]}
                max={[undefined, undefined, 12, 1000000, 30][i]}
                onChange={(e) =>
                  set({ ...a, [k]: i < 2 ? e.target.value : +e.target.value })
                }
              />
            </label>
          ),
        )}
        {pick("format", "Компания", [
          "Любой",
          "Свидание",
          "С друзьями",
          "С детьми",
          "Один",
        ])}
        {pick("mood", "Настроение", ["Любая", "Тихо", "Активно"])}
        {pick("mode", "Как добираемся", ["Пешком", "Транспорт", "Авто"])}
      </div>
      <div className="picktitle">
        <h3>Что интересно?</h3>
        <span aria-live="polite">Выбрано: {a.interests.length}</span>
        {a.interests.length > 0 && (
          <button type="button" onClick={() => set({ ...a, interests: [] })}>
            Очистить выбор
          </button>
        )}
      </div>
      <div className="row interests">
        {types.map((x) => (
          <button
            type="button"
            aria-pressed={a.interests.includes(x)}
            key={x}
            onClick={() =>
              set({
                ...a,
                interests: a.interests.includes(x)
                  ? a.interests.filter((v) => v !== x)
                  : [...a.interests, x],
              })
            }
          >
            {a.interests.includes(x) && <Check aria-hidden="true" />}
            {x}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 my-5">
        <input
          type="checkbox"
          checked={a.rain}
          onChange={(e) => set({ ...a, rain: e.target.checked })}
        />
        На случай дождя — больше мест под крышей
      </label>
      {isPast(a) && (
        <div className="entry" role="alert">
          Это время уже прошло.
          <button type="button" onClick={() => set({ ...a, date: date(1) })}>
            Перенести на завтра
          </button>
        </div>
      )}
      <button disabled={isPast(a)} className="main disabled:opacity-50">
        {adjusting ? "Пересчитать маршрут" : "Показать места"}
      </button>
    </form>
  );
}
