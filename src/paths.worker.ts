import { walk, type Line } from "./walk";
import type { Point } from "./data";
const cache = new Map<string, Promise<Line[]>>();
async function fetchTile(key: string) {
  const response = await fetch("/paths/" + key + ".bin", {
    signal: AbortSignal.timeout(16000),
  });
  if (!response.ok || !response.body) throw Error("tile");
  return (await new Response(
    response.body.pipeThrough(new DecompressionStream("gzip")),
  ).json()) as Line[];
}
self.onmessage = async ({ data }: { data: Point[] }) => {
  try {
    const keys = new Set<string>(
      await (
        await fetch("/paths/index.json", { signal: AbortSignal.timeout(12000) })
      ).json(),
    );
    const legs = await walk(data, async (k) => {
      if (!keys.has(k)) return [];
      if (!cache.has(k)) {
        if (cache.size >= 40) cache.delete(cache.keys().next().value!);
        cache.set(k, fetchTile(k));
      }
      return cache.get(k)!;
    });
    self.postMessage(legs);
  } catch {
    self.postMessage(null);
  }
};
