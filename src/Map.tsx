import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { stations, places } from "./data";
export default function CityMap({
  start,
  ids,
}: {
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
      ...key.split(",").map((i) => places[+i].point),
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
      color: "#146950",
      dashArray: "7 7",
    }).addTo(map);
    map.fitBounds(line.getBounds(), { padding: [35, 35], maxZoom: 16 });
    points.forEach((point, i) => {
      const label = document.createElement("span");
      label.textContent = i ? places[+key.split(",")[i - 1]].name : start;
      L.marker(point, {
        icon: L.divIcon({
          className: "pin",
          html: String(i || "М"),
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
  }, [key, start]);
  return <div className="map" ref={ref} />;
}
