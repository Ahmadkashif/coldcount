import { markWords } from "../engine/words.ts";
import type { OpenBox } from "./book.ts";

const iso = (t: number) => new Date(t * 60000).toISOString().slice(0, 16).replace("T", " ");
const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
/** Every reading used in the count, corrected, with a yes or no for each line of the schedule and what is wrong with it. */
export function hourList(o: OpenBox): string {
  const { lines } = o.result, marks = [...(lines[0]?.breaks ?? []), ...(o.result.best?.questions ?? [])];
  const head = ["Time in the file", ...Array.from({ length: o.result.probes }, (_, i) => `Probe ${i + 1}, °C`), ...lines.map((l) => `In the count for ${l.line.f} °F`), "Remark"];
  const rows = o.readings.map((r) => [iso(r.t), ...Array.from({ length: o.result.probes }, (_, i) => (r.p[i] == null ? "" : String(Math.round(r.p[i]! * 100) / 100))),
    ...lines.map((l) => (l.accepted.runs.some((u) => r.t >= u.start && r.t <= u.end) ? "yes" : "no")), marks.filter((m) => r.t >= m.from && r.t <= m.to).map(markWords).join(". ")]);
  return `\ufeff${[head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}
