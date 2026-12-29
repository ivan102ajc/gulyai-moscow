import type { Leg } from "./walk";
import type { Point } from "./data";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { stations, byId } from "./data";
export default function CityMap({
  step = 0,
  legs,
  fix,
  focus = 0,
  following = false,
  pause,
  explore = false,
  choose,
  start,
  ids,
}: {
  step?: number;
  legs?: (Leg | null)[];
  fix?: Point | null;
  focus?: number;
  following?: boolean;
  pause?: (x: boolean) => void;
  explore?: boolean;
  choose?: (id: number) => void;
  start: string;
  ids: number[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const positioned = !!fix;
  const instance = useRef<L.Map | null>(null);
  const key = ids.join(",");
  useEffect(() => {
    const el = ref.current!,
      map = L.map(el, { scrollWheelZoom: false });
    const points = [
      stations[start],
      ...key.split(",").map((i) => byId[+i].point),
    ];
    const layer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      },
    ).addTo(map);
    layer.on("tileerror", () => {
      el.dataset.offline = "Схема без подложки";
    });
    instance.current = map;
    delete el.dataset.offline;
    map.on("dragstart", () => pause?.(false));
    points.forEach((point, i) => {
      const label = document.createElement(i && explore ? "button" : "span");
      if (i && explore) label.onclick = () => choose?.(+key.split(",")[i - 1]);
      label.textContent = i ? byId[+key.split(",")[i - 1]].name : start;
      L.marker(point, {
        icon: L.divIcon({
          className:
            "pin" +
            (!explore && i
              ? i <= step
                ? " done"
                : i === step + 1
                  ? " next"
                  : ""
              : ""),
          html: i
            ? (!explore && i <= step ? "✓ " : "") + String(i)
            : '<img src="/walk.svg" alt="Старт" />',
          iconSize: [32, 32],
        }),
      })
        .addTo(map)
        .bindPopup(label);
    });
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      instance.current = null;
      map.remove();
    };
  }, [key, start, explore, choose, step, pause]);
  useEffect(() => {
    const map = instance.current;
    if (!map) return;
    const layer = L.layerGroup().addTo(map),
      points = [stations[start], ...key.split(",").map((i) => byId[+i].point)];
    const bounds = L.latLngBounds(explore ? points.slice(1) : points);
    legs?.forEach((leg, i) => {
      if (!leg) return;
      const path = leg.path;
      for (const p of path) bounds.extend(p);
      const active = i === step;
      L.polyline(path, {
        weight: active ? 11 : 8,
        color: "white",
        opacity: 0.93,
        interactive: false,
      }).addTo(layer);
      L.polyline(path, {
        className: active ? "active-road" : "road",
        color: active ? "#034dde" : i < step ? "#337261" : "#8036a6",
        weight: active ? 7 : 4,
        opacity: 1,
        interactive: false,
      }).addTo(layer);
      if (!(active && positioned))
        L.polyline([points[i], path[0]], {
          dashArray: "3 7",
          color: "#504762",
          interactive: false,
        }).addTo(layer);
      L.polyline([path[path.length - 1], points[i + 1]], {
        dashArray: "3 7",
        color: "#504762",
        interactive: false,
      }).addTo(layer);
    });
    if (!following)
      map.fitBounds(bounds, {
        paddingTopLeft: [56, 48],
        paddingBottomRight: [29, 38],
        maxZoom: 17,
        animate: false,
      });
    return () => {
      layer.remove();
    };
  }, [
    key,
    start,
    legs,
    step,
    focus,
    explore,
    choose,
    pause,
    following,
    positioned,
  ]);
  useEffect(() => {
    const map = instance.current;
    if (!map || !fix) return;
    const dot = L.marker(fix, {
      icon: L.divIcon({ className: "my-location gps", iconSize: [20, 20] }),
      zIndexOffset: 2000,
      interactive: false,
      keyboard: false,
    }).addTo(map);
    if (following)
      map.setView(fix, Math.max(17, map.getZoom()), { animate: false });
    return () => {
      dot.remove();
    };
  }, [fix, focus, following, step, start, key, pause, choose, explore]);
  return <div className="map" ref={ref} />;
}
