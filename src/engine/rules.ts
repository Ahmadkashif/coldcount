import data from "../../rules/rules.json" with { type: "json" };

export type Line = { f: number; c: number; days: number };
export type Extend = { overF: number; overC: number; hours: number; voidF: number; voidC: number };
export type Source = { name: string; url: string; kind: string };
export type Schedule = { id: string; pests: string; origin?: string; fruit: string[]; source: string[]; lines: Line[]; extend?: Extend; note?: string };

export const checked = data.checked;
export const sources = data.sources as Record<string, Source>;
export const limits = data.limits;
export const schedules = data.schedules as Schedule[];
export const scheduleIds = schedules.map((s) => s.id) as [string, ...string[]];
export const findSchedule = (id: string) => schedules.find((s) => s.id === id);
export const fruits = [...new Set(schedules.flatMap((s) => s.fruit))].sort();

const citrus = new Set(["Citrus", "Orange", "Grapefruit", "Mandarin", "Lemon", "Tangelo", "Tangor"]);
/** Says when a schedule isn't printed for this fruit or origin. A warning, never a choice: the import permit names the schedule. */
export function mismatch(s: Schedule, fruit: string, origin: string): string | null {
  if (!s.fruit.includes(fruit) && !(s.fruit.includes("Citrus") && citrus.has(fruit))) return `${s.id} doesn't list ${fruit.toLowerCase()}. Check the import permit.`;
  if (s.origin && s.origin.toLowerCase() !== origin.trim().toLowerCase()) return `${s.id} is only for fruit from ${s.origin}. Check the import permit.`;
  return null;
}
