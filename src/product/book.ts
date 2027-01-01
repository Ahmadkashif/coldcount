import { count, type Reading, watch } from "../engine/count.ts";
import { correct, join } from "../engine/read.ts";
import { findSchedule, mismatch } from "../engine/rules.ts";
import type { Scoped } from "../server/scoped.ts";

export type BoxRow = { id: string; created_at: string; updated_at: string; number: string; fruit: string; origin: string; vessel: string; port: string; arrive: string | null; schedule: string; ice: string; note: string; decision: "none" | "accepted" | "rejected"; decision_by: string; decision_on: string | null; decision_note: string; finished_at: string | null };
export type LogRow = { id: string; created_at: string; box_id: string; file_id: string | null; name: string; unit: "C" | "F"; corrected: number; names: string; readings: string; skipped: string; by_name: string; clock: string | null };
export type PaperRow = { id: string; created_at: string; box_id: string; file_id: string; number: string; headline: string; by_name: string; made_on: string };

export const pack = (r: Reading[]) => JSON.stringify(r.map((x) => [x.t, ...x.p]));
export const unpack = (s: string): Reading[] => (JSON.parse(s) as [number, ...(number | null)[]][]).map(([t, ...p]) => ({ t, p }));
export const toMinutes = (local: string | null) => (local ? Date.parse(`${local}Z`) / 60000 : null);

/** One container with all its files joined, corrected and counted. Nothing here is stored: it is worked out again each time. */
export function openBox(data: Scoped, box: BoxRow) {
  const logs = data.list<LogRow>("log", { where: { box_id: box.id } });
  const ice = JSON.parse(box.ice) as (number | null)[];
  const { readings, clashes, repeated } = join(logs.map((l) => (l.corrected ? unpack(l.readings) : correct(unpack(l.readings), ice))));
  const schedule = findSchedule(box.schedule)!, arrival = toMinutes(box.arrive);
  const result = count(readings, schedule, arrival);
  const line = result.best?.line ?? schedule.lines.at(-1)!;
  return { box, logs, ice, readings, clashes, repeated, schedule, arrival, result, line, watch: watch(readings, line, schedule), warning: mismatch(schedule, box.fruit, box.origin), corrected: ice.some((v) => v !== null) && logs.some((l) => !l.corrected) };
}
export type OpenBox = ReturnType<typeof openBox>;
export const openAll = (data: Scoped) => data.list<BoxRow>("box", { desc: true }).map((b) => openBox(data, b));
