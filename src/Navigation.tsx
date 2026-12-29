import {Voice} from "./Voice";
import { useEffect, useState, useRef, useMemo, lazy, Suspense } from "react";
import {
  Navigation,
  MapPinned,
  LocateFixed,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { byId, type Point } from "./data";
import { locate, meters, type Leg } from "./walk";
import type { Trip } from "./planner";
const CityMap = lazy(() => import("./Map"));
type Legs = (Leg | null)[];
export default function Navigator({
  trip,
  step,
  roads,
  advance,
  retry,
}: {
  retry: () => void;
  trip: Trip;
  step: number;
  roads?: Legs;
  advance: (i: number) => void;
}) {
  const { ids, a } = trip,
    foot = a.mode === "Пешком",
    target = byId[ids[step]],
    leg = roads?.[step];
  const [active, start] = useState(false),
    [fix, position] = useState<Point | null>(null),
    [error, warn] = useState(""),
    [detour, setRoute] = useState<Leg | null>(null),
    [busy, wait] = useState(false),
    [full, expand] = useState(false),
    [focus, zoom] = useState(0),
    [follow, track] = useState(true);
  const current = detour || leg,
    navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!active || !target) return;
    let alive = true,
      last = 0,
      worker: Worker | undefined,
      route = leg;
    const stop = (s: string) => {
      if (!alive) return;
      warn(s);
      start(false);
      position(null);
      expand(false);
      wait(false);
      setRoute(null);
    };
    if (!navigator.geolocation) {
      stop("Геолокация недоступна");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (!alive) return;
        const pt: Point = [coords.latitude, coords.longitude];
        position(pt);
        if (coords.accuracy > 70) {
          warn("Слабый сигнал GPS. Проверьте позицию.");
          return;
        }
        warn("");
        if (meters(pt, target.point) > 18000) {
          warn("Слишком далеко от следующей точки.");
          return;
        }
        if (
          (!route || locate(route, pt).off > Math.max(38, coords.accuracy)) &&
          Date.now() - last > 10000 &&
          !worker
        ) {
          last = Date.now();
          wait(true);
          worker = new Worker(new URL("./paths.worker.ts", import.meta.url), {
            type: "module",
          });
          const done = (next?: Leg) => {
            worker?.terminate();
            worker = undefined;
            if (!alive) return;
            wait(false);
            if (next) {
              route = next;
              setRoute(next);
            } else warn("Нет пути от GPS. Показан предыдущий маршрут.");
          };
          worker.onmessage = (e) => done(e.data?.[0]);
          worker.onerror = () => done();
          worker.postMessage([pt, target.point]);
        }
      },
      (e) => {
        if (e.code === 1) stop("Разрешите геопозицию в настройках браузера.");
        else if (alive) warn("Нет сигнала GPS. Жду позицию…");
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 },
    );
    return () => {
      alive = false;
      navigator.geolocation.clearWatch(id);
      worker?.terminate();
    };
  }, [active, leg, target]);
  useEffect(() => {
    if (!full) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    document.addEventListener("keydown", handler);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", handler);
    };
  }, [full]);
  const progress = fix && current ? locate(current, fix) : null;
  const along = progress?.along || 0;
  const turn = current?.turns.find((t) => t.at > along + 4);
  const near = fix && target && meters(fix, target.point) < 35;
  const remaining=turn?Math.max(1,Math.round(turn.at-along)):0;
  const voice=error||busy||!fix?null:near?['near','Вы рядом с точкой. Проверьте вход.']:!progress||progress.off>38?['off','Сверьтесь с картой. Вы вне линии пути.']:turn?[`${detour?'new':'base'}:${turn.at}:${remaining<=15?'now':remaining<=50?'soon':'ahead'}`,`Через ${remaining} метров. ${turn.text}`]:['end','Уточните вход на месте'];
  const shown = useMemo(
    () => roads?.map((r, i) => (i === step && detour ? detour : r)),
    [roads, step, detour],
  );
  function stop() {
    start(false);
    position(null);
    expand(false);
    setRoute(null);
    warn("");
    wait(false);
    track(false);
  }
  return (
    <section
      ref={navRef}
      className={"navigator" + (full ? " immersive" : "")}
      aria-label="Карта прогулки"
    >
      <div className="navtop">
        <div>
          {active ? (
            <>
              <small>
                {detour ? "Перестроено · " : ""}
                {step + 1}. {target.name}
              </small>
              <b>
                {error ||
                  (!fix
                    ? "Определяю позицию…"
                    : busy
                      ? "Перестраиваю путь…"
                      : near
                        ? "Вы рядом с точкой"
                        : progress && progress.off > 38
                          ? "Вы вне линии пути. Сверьтесь с картой"
                          : turn
                            ? `${turn.text} через ${Math.round(turn.at - along)} м`
                            : "Уточните вход на месте")}
              </b>
            </>
          ) : (
            <>
              <small>
                {foot
                  ? roads
                    ? roads.every(Boolean)
                      ? "По пешеходным дорожкам"
                      : "Не все участки доступны"
                    : "Строю путь по улицам…"
                  : "Обзор остановок"}
              </small>
              <b>{target ? `${step + 1}. ${target.name}` : "Весь маршрут"}</b>
            </>
          )}
        </div>
        <button
          aria-label={full ? "Свернуть карту" : "Развернуть карту"}
          onClick={() => expand(!full)}
        >
          {full ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      <Suspense fallback={<p>Загружаем карту…</p>}>
        <CityMap
          start={a.start}
          ids={ids}
          step={step}
          legs={shown}
          fix={fix}
          focus={focus}
          following={follow && active}
          pause={track}
        />
      </Suspense>
      <div className="navinfo">
        {current && (
          <b>
            {Math.max(0, Math.round(current.meters - along))} м · ≈{" "}
            {Math.max(1, Math.ceil((current.meters - along) / 77))} мин до конца
            участка
          </b>
        )}
        {active&&<Voice cue={voice?.[0]||""} message={voice?.[1]||""}/>}
        {!active && error && <p role="alert">{error}</p>}
        {foot && roads && roads.some((x) => !x) && (
          <p>
            Для части пути нет данных. Используйте «Как добраться» у остановки.
          </p>
        )}
        {foot && !active && roads?.some((x) => !x) && (
          <button onClick={retry}>Повторить расчёт</button>
        )}
        {!foot && (
          <p>
            Для транспорта и авто доступны метки. Маршрут по дорогам — по кнопке
            «Как добраться».
          </p>
        )}
        {foot && target && (
          <div className="row">
            {active ? (
              <>
                <button
                  aria-label="Показать меня"
                  onClick={() => {
                    track(true);
                    zoom(focus + 1);
                  }}
                >
                  <LocateFixed />
                </button>
                <button
                  className="main"
                  onClick={() => {
                    stop();
                    advance(step + 1);
                  }}
                >
                  Отметить визит
                </button>
                <button onClick={stop} aria-label="Завершить навигацию">
                  Стоп
                </button>
              </>
            ) : (
              <button
                className="main"
                disabled={!roads}
                onClick={() => {
                  warn("");
                  track(true);
                  start(true);
                  expand(true);
                }}
              >
                <Navigation />
                Начать навигацию
              </button>
            )}
            <button
              aria-label="Весь маршрут"
              onClick={() => {
                track(false);
                zoom(focus + 1);
              }}
            >
              <MapPinned />
            </button>
          </div>
        )}
        {foot && !active && (
          <small>
            Синий — следующий участок, фиолетовый — дальше, зелёный — пройдено.
            GPS включается по кнопке. Пунктир — расстояние до дорожки, не
            указание пройти напрямую. Входы и перекрытия проверяйте на месте.
          </small>
        )}
        {current && !active && (
          <details>
            <summary>Повороты и переходы</summary>
            {current.turns.map((t, i) => (
              <p key={i}>
                {Math.round(t.at)} м от начала · {t.text}
              </p>
            ))}
          </details>
        )}
      </div>
    </section>
  );
}