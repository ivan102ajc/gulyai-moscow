import { useEffect, useState } from "react";
import type { Leg } from "./walk";
import { stations, byId } from "./data";
import type { Trip } from "./planner";
export function useRoads(trip: Trip, enabled: boolean) {
  const [result, set] = useState<{ key: string; legs: (Leg | null)[] }>();
  const key =
    enabled && trip.a.mode === "Пешком" && trip.ids.length
      ? JSON.stringify([
          stations[trip.a.start],
          ...trip.ids.map((id) => byId[id].point),
        ])
      : "";
  useEffect(() => {
    if (!key || key === result?.key) return;
    const points = JSON.parse(key);
    const worker = new Worker(new URL("./paths.worker.ts", import.meta.url), {
      type: "module",
    });
    const finish = (legs?: (Leg | null)[]) => {
      set({ key, legs: legs || Array(points.length - 1).fill(null) });
      worker.terminate();
    };
    worker.onmessage = (e) => finish(e.data);
    worker.onerror = () => finish();
    worker.postMessage(points);
    return () => worker.terminate();
  }, [key, result?.key]);
  return {
    roads: result?.key === key ? result?.legs : undefined,
    retry: () => set(undefined),
  };
}
