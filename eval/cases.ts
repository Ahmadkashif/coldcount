// 40 voyages worked out by hand from the rule. Hours count from the first reading. All readings are made up.
// Case 5 was first worked out wrong by hand (second date 408). The jump falls before the 34 °F count starts, so it asks nothing. Corrected December 31, 2026.
import type { Reading } from "../src/engine/count.ts";

/** n readings of these probes, or a hole of `skip` extra hours. */
type Part = { n: number; p: (number | null)[] } | { skip: number };
export type Case = { what: string; schedule?: string; unit?: "F"; every?: number; parts: Part[]; arrive: number; state: string; finish: number | null; strict?: number | null };
const c3 = (n: number, a: number, b = a, c = b): Part => ({ n, p: [a, b, c] });
const slow = (...v: number[]): Part[] => v.map((x) => ({ n: 1, p: [0.5, 0.5, x] }));
const all = (...v: number[]): Part[] => v.map((x) => c3(1, x));
const spike = [c3(120, 0.5), c3(4, 0.5, 0.5, 1.4), c3(100, 0.5)];
const hill = [c3(120, 0.5), ...slow(0.8, 1.1, 1.4, 1.4, 1.1, 0.8), c3(100, 0.5)];

export const cases: Case[] = [
  { what: "Cold from the first hour, file runs past day 14", parts: [c3(400, 0.5)], arrive: 480, state: "complete", finish: 336 },
  { what: "Ten warm hours first, then cold past day 14", parts: [c3(10, 3), c3(400, 0.5)], arrive: 480, state: "complete", finish: 346 },
  { what: "Hour 99, still counting, plenty of time", parts: [c3(100, 0.5)], arrive: 480, state: "ontime", finish: 336 },
  { what: "Hour 99, ship docks before day 14", parts: [c3(100, 0.5)], arrive: 300, state: "late", finish: 336 },
  { what: "One probe reaches 34 °F a day after the others", parts: [c3(24, 0.5, 0.5, 1.5), c3(100, 0.5, 0.5, 0.9)], arrive: 480, state: "ontime", finish: 360 },
  { what: "Four hours at 1.4 °C on day 6: the 35 °F line still counts", parts: spike, arrive: 480, state: "ontime", finish: 384, strict: 460 },
  { what: "The same, ship docks on hour 440: an officer decides", parts: spike, arrive: 440, state: "ask", finish: 384, strict: 460 },
  { what: "The same, ship docks on hour 370: too late on every line", parts: spike, arrive: 370, state: "late", finish: 384, strict: 460 },
  { what: "A slow rise to 1.4 °C and back, no jump", parts: hill, arrive: 440, state: "ontime", finish: 384 },
  { what: "The same, one hour too late", parts: hill, arrive: 383, state: "late", finish: 384 },
  { what: "The same, done in the hour of arrival", parts: hill, arrive: 384, state: "ontime", finish: 384 },
  { what: "One missing hour, plenty of time", parts: [c3(100, 0.5), { skip: 1 }, c3(100, 0.5)], arrive: 480, state: "ontime", finish: 336, strict: 437 },
  { what: "One missing hour, and time only if it is accepted", parts: [c3(100, 0.5), { skip: 1 }, c3(100, 0.5)], arrive: 400, state: "ask", finish: 336, strict: 437 },
  { what: "One missing hour, count done only if it is accepted", parts: [c3(100, 0.5), { skip: 1 }, c3(300, 0.5)], arrive: 480, state: "completeAsk", finish: 336, strict: 437 },
  { what: "One missing hour, and a full count after it", parts: [c3(100, 0.5), { skip: 1 }, c3(340, 0.5)], arrive: 480, state: "complete", finish: 336, strict: 437 },
  { what: "Probe 3 silent for three hours", parts: [c3(100, 0.5), { n: 3, p: [0.5, 0.5, null] }, c3(100, 0.5)], arrive: 400, state: "ask", finish: 336, strict: 439 },
  { what: "Warm after the count was done", parts: [c3(340, 0.5), c3(20, 5)], arrive: 480, state: "complete", finish: 336 },
  { what: "Warm one hour before the count was done", parts: [c3(336, 0.5), c3(5, 5), c3(10, 0.5)], arrive: 600, state: "late", finish: 677 },
  { what: "The last reading is the hour the count is done", parts: [c3(337, 0.5)], arrive: 600, state: "complete", finish: 336 },
  { what: "One reading short", parts: [c3(336, 0.5)], arrive: 480, state: "ontime", finish: 336 },
  { what: "Only two pulp probes", parts: [{ n: 400, p: [0.5, 0.5] }], arrive: 480, state: "waiting", finish: null },
  { what: "Never cold enough, still time", parts: [c3(100, 3)], arrive: 480, state: "waiting", finish: 435 },
  { what: "Never cold enough, no time left", parts: [c3(100, 3)], arrive: 400, state: "late", finish: 435 },
  { what: "Exactly 1.11 °C", parts: [c3(400, 1.11)], arrive: 480, state: "complete", finish: 336 },
  { what: "1.12 °C misses the 34 °F line, holds the 35 °F line", parts: [c3(400, 1.12)], arrive: 480, state: "complete", finish: 384 },
  { what: "Exactly 34.0 °F", unit: "F", parts: [c3(400, 34)], arrive: 480, state: "complete", finish: 336 },
  { what: "34.1 °F misses the 34 °F line", unit: "F", parts: [c3(400, 34.1)], arrive: 480, state: "complete", finish: 384 },
  { what: "A step of 0.7 °F in an hour is allowed", unit: "F", parts: [c3(100, 33), c3(100, 33.7)], arrive: 400, state: "ontime", finish: 336 },
  { what: "A step of 0.8 °F in an hour is not", unit: "F", parts: [c3(100, 33), c3(100, 33.8)], arrive: 400, state: "ask", finish: 336, strict: 436 },
  { what: "A fourth probe sits at 2.0 °C", parts: [{ n: 440, p: [0.5, 0.5, 0.5, 2] }], arrive: 480, state: "complete", finish: 432 },
  { what: "T107-e, 22 clean days", schedule: "T107-e", parts: [c3(540, -0.7)], arrive: 600, state: "complete", finish: 528 },
  { what: "T107-e doesn't start at -0.4 °C", schedule: "T107-e", parts: [c3(10, -0.4), c3(100, -0.7)], arrive: 600, state: "ontime", finish: 538 },
  { what: "T107-e, five hours over 31.5 °F add eight", schedule: "T107-e", parts: [c3(100, -0.7), ...all(-0.45), c3(5, -0.2), ...all(-0.45), c3(100, -0.7)], arrive: 600, state: "ontime", finish: 536 },
  { what: "T107-e, over 34 °F voids it", schedule: "T107-e", parts: [c3(100, -0.7), ...all(-0.4, -0.1, 0.2, 0.5, 0.8, 1.1, 1.2, 1.1, 0.8, 0.5, 0.2, -0.1, -0.4), c3(100, -0.7)], arrive: 700, state: "ontime", finish: 641 },
  { what: "T107-e, over 31.5 °F on two days adds sixteen hours", schedule: "T107-e", parts: [c3(100, -0.7), ...all(-0.45, -0.2, -0.45), c3(27, -0.7), ...all(-0.45, -0.2, -0.45), c3(100, -0.7)], arrive: 560, state: "ontime", finish: 544 },
  { what: "Readings every 15 minutes", every: 15, parts: [c3(400, 0.5)], arrive: 480, state: "ontime", finish: 336 },
  { what: "Every 15 minutes, 0.6 °C in one hour by small steps", every: 15, parts: [c3(400, 0.4), ...all(0.55, 0.7, 0.85), c3(400, 1)], arrive: 400, state: "ask", finish: 336, strict: 437 },
  { what: "T107-a-1: broken at 34 °F, holds at 35 °F", schedule: "T107-a-1", parts: hill, arrive: 420, state: "ontime", finish: 408 },
  { what: "T107-c at -0.1 °C, 11 days", schedule: "T107-c", parts: [c3(270, -0.1)], arrive: 480, state: "complete", finish: 264 },
  { what: "T107-a-2 at 2.9 °C, 20 days", schedule: "T107-a-2", parts: [c3(490, 2.9)], arrive: 600, state: "complete", finish: 480 },
];

export const T0 = Date.UTC(2026, 8, 1) / 60000;
export function readingsOf(c: Case): Reading[] {
  const out: Reading[] = [], step = c.every ?? 60;
  let t = T0;
  for (const part of c.parts) {
    if ("skip" in part) { t += part.skip * 60; continue; }
    for (let i = 0; i < part.n; i++, t += step) out.push({ t, p: part.p.map((v) => (v === null || c.unit !== "F" ? v : Math.round(((v - 32) / 1.8) * 1e5) / 1e5)) });
  }
  return out;
}
