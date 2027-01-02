import { containerNumber } from "../engine/container.ts";
import type { Reading } from "../engine/count.ts";
import { clockOf, readLog } from "../engine/read.ts";
import { readText } from "../engine/table.ts";
import { voyage, type Voyage } from "../engine/voyage.ts";
import { db } from "../server/db.ts";
import { saveFile } from "../server/files.ts";
import type { Scoped } from "../server/scoped.ts";
import { dayOf, today } from "../server/zone.ts";
import { type BoxRow, openBox } from "./book.ts";
import { storeLog } from "./logs.ts";
import { makePaper } from "./papers.ts";
import { isWorkday } from "./workdays.ts";

const two = (n: number) => String(n).padStart(2, "0");
/** The layout many carrier exports share: date, time, set point, return air, then the pulp probes. */
export const csvOf = (r: Reading[], setPoint = -0.5) => `Date,Time,Setpoint °C,Return air °C,USDA1 °C,USDA2 °C,USDA3 °C\r\n${r.map((x) => { const d = new Date(x.t * 60000); return [`${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`, `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`, setPoint.toFixed(1), ((x.p[0] ?? 0.4) - 0.2).toFixed(1), ...x.p.map((v) => (v === null ? "---" : v.toFixed(1)))].join(","); }).join("\r\n")}\r\n`;
/** A made-up number with a right check digit. */
export const madeUp = (serial: number) => { for (let d = 0; d < 10; d++) { const c = containerNumber(`ZZZU${serial}${d}`); if (c.ok) return c.number; } throw new Error("no digit fits"); };

type Story = Omit<Voyage, "start" | "hours"> & { serial: number; fruit: string; origin: string; vessel: string; port: string; schedule: string; ago: number; docks: number; split?: number; empty?: boolean; setPoint?: number; note?: string; paper?: boolean; accepted?: boolean };
/** All of them are loaded warm, and 7 CFR 305.6(d)(4) allows cooling in the container only when an officer approves it. */
const approved = "An officer approved cooling the fruit in the container.";
/** Seven made-up containers, one for each thing that can happen. Days move with today. `tests/api/sample-facts.test.ts` holds each fruit and country to its schedule. */
const stories: Story[] = [
  { serial: 100201, fruit: "Mandarin", origin: "Morocco", vessel: "Sample Plover", port: "Philadelphia", schedule: "T107-a", ago: 8, docks: 12.4, base: [0.4, 0.6, 0.9], warm: [{ probe: 2, at: 150, hours: 13, by: 1.05 }], split: 100, note: "Carrier says the container was unplugged while it changed ships on day 7.", paper: true },
  { serial: 100202, fruit: "Blueberry", origin: "Peru", vessel: "Sample Heron", port: "Philadelphia", schedule: "T107-a-1", ago: 11, docks: 6.5, base: [0.3, 0.5, 0.7], gaps: [{ at: 181, hours: 4 }], paper: true },
  { serial: 100203, fruit: "Plum", origin: "South Africa", vessel: "Sample Petrel", port: "Newark", schedule: "T107-e", ago: 9, docks: 14.2, setPoint: -1.5, base: [-1.1, -1, -0.95], warm: [{ probe: 2, at: 170, hours: 20, by: 2.5 }] },
  { serial: 100204, fruit: "Kiwi", origin: "Italy", vessel: "Sample Curlew", port: "Wilmington", schedule: "T107-a", ago: 18, docks: -1.2, base: [0.3, 0.5, 0.7], paper: true, accepted: true },
  { serial: 100205, fruit: "Grape", origin: "Peru", vessel: "Sample Tern", port: "Wilmington", schedule: "T107-a-1", ago: 16, docks: 1.3, base: [0.4, 0.5, 0.7], silent: [{ probe: 1, at: 120, hours: 3 }] },
  { serial: 100206, fruit: "Grape", origin: "Peru", vessel: "Sample Gannet", port: "Miami", schedule: "T107-a-1", ago: 0.3, docks: 16.7, base: [0.4, 0.6, 0.8] },
  { serial: 100207, fruit: "Blueberry", origin: "Peru", vessel: "Sample Gannet", port: "Miami", schedule: "T107-a-1", ago: 0, docks: 16.7, base: [0.4, 0.6, 0.8], empty: true },
];

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Every name and reading is made up. */
export async function seedSample({ id, data }: { id: string; data: Scoped }) {
  const now = Math.floor(Date.now() / 3600_000) * 60, who = "Sample Owner", iso = (t: number) => new Date(t * 60000).toISOString();
  // Added before this month, so the sample leaves the visitor room to add containers of their own.
  const before = new Date(Date.parse(`${today({ id }).slice(0, 7)}-01T00:00:00Z`) - 15 * 3600_000).toISOString();
  const said = (t: number, action: string, subject: string) => db().prepare("insert into audit (workspace_id, user_id, user_name, action, subject, at) values (?, null, ?, ?, ?, ?)").run(id, who, action, subject, iso(t));
  const events: [number, string, string][] = [];
  for (const s of stories) {
    const start = now - Math.round(s.ago * 24) * 60;
    const box = data.insert<BoxRow>("box", { number: madeUp(s.serial), fruit: s.fruit, origin: s.origin, vessel: s.vessel, port: s.port, schedule: s.schedule, arrive: iso(now + Math.round(s.docks * 24) * 60).slice(0, 16), note: s.note ? `${approved} ${s.note}` : approved, created_at: before });
    events.push([start, "box.added", box.number]);
    if (s.empty) continue;
    // The readings end now, or when the ship docked.
    const all = voyage({ ...s, start, hours: Math.round(s.ago * 24) + Math.min(0, Math.round(s.docks * 24)) });
    // The second file starts a day before the first one ends, as carriers' files do.
    const parts = s.split ? [all.filter((r) => r.t <= start + s.split! * 60), all.filter((r) => r.t >= start + (s.split! - 24) * 60)] : [all];
    for (const [i, part] of parts.entries()) {
      const text = csvOf(part, s.setPoint), rows = readText(text), read = readLog(rows), t = part.at(-1)!.t, name = `${box.number}-probes${parts.length > 1 ? `-${i + 1}` : ""}.csv`;
      const file = await saveFile(id, null, { name, bytes: new TextEncoder().encode(text) });
      storeLog(data, box, read, { name, fileId: file.id, by: who, corrected: false, clock: clockOf(rows, read.match), at: iso(t) });
      events.push([t, "log.loaded", `${name} for ${box.number}`]);
    }
    // Decided yesterday, or this morning when yesterday was a day off.
    if (s.accepted) { const on = [now - 1440, now - 60].find((t) => isWorkday(dayOf({ id }, t * 60_000))) ?? now - 1440; data.update("box", box.id, { decision: "accepted", decision_by: "Port officer (made up)", decision_on: dayOf({ id }, on * 60_000), decision_note: "Record checked at the port." }); events.push([on, "box.decided", box.number]); }
    if (s.paper) { const at = now - 30; await makePaper({ id, userId: null, data, sample: true }, openBox(data, data.get<BoxRow>("box", box.id)), who, new Date(at * 60000)); events.push([at, "paper.made", box.number]); }
  }
  for (const [t, a, subject] of events.sort((x, y) => x[0] - y[0])) said(t, a, subject);
}
