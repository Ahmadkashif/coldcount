import { voyage } from "@/engine/voyage";
import { csvOf, madeUp } from "@/product/seed";
import { type Person, upload } from "./helpers";

let serial = 200001;
export const T0 = Date.UTC(2026, 8, 1, 6) / 60000;
export const newBox = (x: Record<string, unknown> = {}) => ({ number: madeUp(serial++), fruit: "Blueberry", origin: "Peru", arrive: "2026-09-21T08:00", schedule: "T107-a", ...x });
/** A made-up probe file: `hours` of cold fruit, with whatever goes wrong. */
export const file = (hours: number, more: Partial<Parameters<typeof voyage>[0]> = {}, start = T0) => csvOf(voyage({ start, hours, base: [0.4, 0.6, 0.8], ...more }));
export const form = (text: string, more: Record<string, string> = {}, name = "probes.csv") => { const f = upload(name, text); for (const [k, v] of Object.entries(more)) f.set(k, v); return f; };
export async function loaded(p: Person, hours = 200, box: Record<string, unknown> = {}, more = {}) {
  const { box: b } = await p.ok("POST", "/api/boxes", newBox(box));
  const { log } = await p.ok("POST", `/api/boxes/${b.id}/logs`, form(file(hours, more), { save: "1" }));
  return { id: b.id as string, number: b.number as string, log: log.id as string };
}
export const state = async (p: Person, id: string) => (await p.ok("GET", "/api/boxes")).boxes.find((b: { id: string }) => b.id === id);
