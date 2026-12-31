// The two ways a person checks a probe file in a spreadsheet today. Both use the line of the schedule that most readings fit.
import type { Reading } from "../src/engine/count.ts";
import type { Schedule } from "../src/engine/rules.ts";

const warmest = (r: Reading) => Math.max(...r.p.map((v) => v ?? -Infinity));
function lineFor(r: Reading[], s: Schedule) {
  const mid = r.map(warmest).sort((a, b) => a - b)[r.length >> 1];
  return s.lines.find((l) => mid <= l.c + 0.002) ?? s.lines.at(-1)!;
}
/** Colours the cold hours and adds them up. */
export function addHours(r: Reading[], s: Schedule): number | null {
  const l = lineFor(r, s), step = r[1].t - r[0].t, need = l.days * 1440;
  let sum = -step;
  for (const x of r) if (warmest(x) <= l.c + 0.002) { sum += step; if (sum >= need) return x.t; }
  return r.at(-1)!.t + need - Math.max(0, sum);
}
/** Finds the last red hour and counts days from the next cold one. */
export function lastRed(r: Reading[], s: Schedule): number | null {
  const l = lineFor(r, s);
  let start: number | null = null;
  for (const x of r) {
    if (warmest(x) > l.c + 0.002) start = null; else start ??= x.t;
  }
  return (start ?? r.at(-1)!.t) + l.days * 1440;
}
