import type { Point } from "./data.ts";
export type Line = [string, number, ...number[]];
export type Leg = {
  path: Point[];
  meters: number;
  offsets: number[];
  turns: { at: number; text: string }[];
  gap: number;
};
type Node = {
  p: Point;
  edges: [Node, string, number][];
  g: number;
  from?: Node;
  via: string;
};
export function meters(a: Point, b: Point) {
  return Math.hypot((a[0] - b[0]) * 111200, (a[1] - b[1]) * 62600);
}
function direction(a: Point, b: Point) {
  return (Math.atan2((b[1] - a[1]) * 0.563, b[0] - a[0]) * 180) / Math.PI;
}
function describe(nodes: Node[], gap: number): Leg {
  const path = nodes.map((n) => n.p),
    offsets = [0],
    turns: Leg["turns"] = [];
  for (let i = 1; i < path.length; i++)
    offsets.push(offsets[i - 1] + meters(path[i - 1], path[i]));
  for (let i = 1; i < path.length - 1; i++) {
    let before = i - 1,
      after = i + 1;
    while (before > 0 && offsets[i] - offsets[before] < 9) before--;
    while (after < path.length - 1 && offsets[after] - offsets[i] < 9) after++;
    const angle =
      ((direction(path[i], path[after]) -
        direction(path[before], path[i]) +
        540) %
        360) -
      180;
    const name = nodes[i + 1].via;
    const landmark =
      (name === "Лестница" || name === "Переход") && name !== nodes[i].via;
    if (
      !landmark &&
      (Math.abs(angle) < 42 || offsets[i] - (turns.at(-1)?.at ?? -20) < 13)
    )
      continue;
    const side = angle > 0 ? "Направо" : "Налево";
    turns.push({
      at: offsets[i],
      text: landmark ? name : side + (name ? " · " + name : ""),
    });
  }
  const length = offsets.at(-1)!;
  turns.push({ at: length, text: "Конец участка" });
  return { path, offsets, meters: Math.round(length), turns, gap };
}
function route(lines: Line[][], a: Point, b: Point): Leg | null {
  const graph = new Map<number, Node>();
  for (const tile of lines)
    for (const line of tile) {
      let prev: Node | undefined;
      for (let i = 2; i < line.length; i += 3) {
        const id = +line[i];
        let node = graph.get(id);
        if (!node) {
          node = {
            p: [+line[i + 1] / 1e6, +line[i + 2] / 1e6],
            edges: [],
            g: Infinity,
            via: "",
          };
          graph.set(id, node);
        }
        if (prev) {
          const d = meters(prev.p, node.p);
          if (line[1] >= 0) prev.edges.push([node, line[0], d]);
          if (line[1] <= 0) node.edges.push([prev, line[0], d]);
        }
        prev = node;
      }
    }
  const nearest = (pt: Point) => {
    const near: [Node, number][] = [];
    for (const node of graph.values()) {
      const d = meters(node.p, pt);
      if (d <= 160) near.push([node, d]);
    }
    return near.sort((x, y) => x[1] - y[1]).slice(0, 32);
  };
  const ends = new Map(nearest(b)),
    heap: [number, Node, number][] = [];
  function put(n: Node) {
    const item: [number, Node, number] = [n.g + meters(n.p, b), n, n.g];
    let i = heap.length;
    while (i) {
      const parent = (i - 1) >> 1;
      if (heap[parent][0] <= item[0]) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = item;
  }
  for (const [n, d] of nearest(a)) {
    n.g = 5 * d;
    put(n);
  }
  let best = Infinity,
    winner: Node | undefined;
  while (heap.length) {
    const [f, n, g] = heap[0],
      last = heap.pop()!;
    if (f >= best) break;
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let j = i * 2 + 1;
        if (heap[j + 1] && heap[j + 1][0] < heap[j][0]) j++;
        if (heap[j][0] >= last[0]) break;
        heap[i] = heap[j];
        i = j;
      }
      heap[i] = last;
    }
    if (g !== n.g) continue;
    const end = ends.get(n);
    if (end !== undefined && g + end * 5 < best) {
      best = g + end * 5;
      winner = n;
    }
    for (const [next, name, d] of n.edges) {
      if (g + d < next.g) {
        next.g = g + d;
        next.from = n;
        next.via = name;
        put(next);
      }
    }
  }
  if (!winner) return null;
  const nodes: Node[] = [];
  for (let n: Node | undefined = winner; n; n = n.from) nodes.push(n);
  nodes.reverse();
  const gap = Math.round(meters(nodes[0].p, a) + meters(winner.p, b));
  if (nodes.length < 2 && meters(a, b) > 35) return null;
  return describe(nodes, gap);
}
export async function walk(
  points: Point[],
  load: (key: string) => Promise<Line[]>,
) {
  const legs: (Leg | null)[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    let result: Leg | null = null;
    for (const margin of [0.005, 0.017]) {
      const keys: string[] = [];
      for (
        let y = Math.floor((Math.min(a[0], b[0]) - margin) * 50);
        y <= Math.floor((Math.max(a[0], b[0]) + margin) * 50);
        y++
      )
        for (
          let x = Math.floor((Math.min(a[1], b[1]) - margin * 2) * 25);
          x <= Math.floor((Math.max(a[1], b[1]) + margin * 2) * 25);
          x++
        )
          keys.push(`${y}-${x}`);
      if (keys.length > 36) break;
      result = route(await Promise.all(keys.map(load)), a, b);
      if (result) break;
    }
    legs.push(result);
  }
  return legs;
}
export function locate(leg: Leg, pt: Point) {
  let off = meters(pt, leg.path[0]),
    along = 0;
  for (let i = 1; i < leg.path.length; i++) {
    const a = leg.path[i - 1],
      b = leg.path[i],
      dx = (b[1] - a[1]) * 0.563,
      dy = b[0] - a[0];
    const t = Math.min(
      1,
      Math.max(
        0,
        ((pt[1] - a[1]) * 0.563 * dx + (pt[0] - a[0]) * dy) /
          (dx * dx + dy * dy || 1),
      ),
    );
    const d = meters(pt, [a[0] + dy * t, a[1] + (b[1] - a[1]) * t]);
    if (d < off) {
      off = d;
      along = leg.offsets[i - 1] + t * (leg.offsets[i] - leg.offsets[i - 1]);
    }
  }
  return { off, along };
}
