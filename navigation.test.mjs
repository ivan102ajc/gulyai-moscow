import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { walk, locate } from "./src/walk.ts";
const load = async (key) => {
  try {
    return JSON.parse(gunzipSync(await readFile(`public/paths/${key}.bin`)));
  } catch {
    return [];
  }
};
for (const pts of [
  [
    [55.752, 37.601],
    [55.75654, 37.60493],
    [55.751, 37.596],
  ],
  [
    [55.7572, 37.6154],
    [55.75359, 37.6215],
    [55.751214, 37.62895],
  ],
  [
    [55.821, 37.641],
    [55.829, 37.63],
    [55.835, 37.622],
  ],
  [
    [55.741, 37.627],
    [55.741, 37.62],
    [55.742688, 37.612719],
  ],
]) {
  const legs = await walk(pts, load);
  for (const l of legs) {
    assert(l && l.path.length > 3 && l.meters > 100 && l.meters < 5000);
    assert(locate(l, l.path[1]).off < 2);
    assert(locate(l, [55, 37]).off > 500);
    console.log(l.meters, l.path.length, l.turns.length);
  }
}
