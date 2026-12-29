import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { stations, byId } from "./data";
export default function CityMap({
  explore = false,
  choose,
  start,
  ids,
}: {
  explore?: boolean;
  choose?: (id: number) => void;
  start: string;
  ids: number[];
}) {
  const ref = useRef<HTMLDivElement>(null);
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
    const line = L.polyline(points, {
      opacity: explore ? 0 : 1,
      color: "#d25226",
      dashArray: "7 7",
    }).addTo(map);
    map.fitBounds(line.getBounds(), { padding: [35, 35], maxZoom: 16 });
    points.forEach((point, i) => {
      const label = document.createElement(i && explore ? "button" : "span");
      if (i && explore) label.onclick = () => choose?.(+key.split(",")[i - 1]);
      label.textContent = i ? byId[+key.split(",")[i - 1]].name : start;
      L.marker(point, {
        icon: L.divIcon({
          className: "pin",
          html: i ? String(i) : '<img src="/walk.svg" alt="Старт" />',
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
      map.remove();
    };
  }, [key, start, explore, choose]);
  return <div className="map" ref={ref} />;
}
