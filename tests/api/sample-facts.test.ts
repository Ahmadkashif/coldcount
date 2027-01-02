import { afterEach, expect, test, vi } from "vitest";
import { containerNumber } from "@/engine/container";
import { scraps } from "@/product/demo";
import { isWorkday } from "@/product/workdays";
import { db } from "@/server/db";
import { Browser } from "./helpers";

const table = "7 CFR 305.2, 2009 print, https://www.govinfo.gov/content/pkg/CFR-2009-title7-vol5/pdf/CFR-2009-title7-vol5-sec305-2.pdf";
/** The schedule for each fruit and country in the sample, and where we read it. The pests of the country decide it, not the fruit alone. */
const pairs: { fruit: string; origin: string; schedule: string; source: string }[] = [
  { fruit: "Mandarin", origin: "Morocco", schedule: "T107-a", source: `${table}, Morocco: tangerine` },
  { fruit: "Kiwi", origin: "Italy", schedule: "T107-a", source: `${table}, Italy: kiwi` },
  { fruit: "Plum", origin: "South Africa", schedule: "T107-e", source: `${table}, South Africa: nectarine, peach, plum` },
  { fruit: "Grape", origin: "Peru", schedule: "T107-a-1", source: `${table}, Peru: grape` },
  { fruit: "Blueberry", origin: "Peru", schedule: "T107-a-1", source: "APHIS bulletin of March 13, 2018, https://content.govdelivery.com/accounts/USDAAPHIS/bulletins/1e1c551, names both Anastrepha fraterculus and Ceratitis capitata, which T107-a-1 is for" },
];
type Row = { id: string; number: string; fruit: string; origin: string; schedule: string; vessel: string; port: string; arrive: string; decision: string; decision_on: string | null };
async function sample(at?: string) {
  if (at) vi.useFakeTimers({ toFake: ["Date"], now: new Date(at) });
  const s = new Browser();
  await s.ok("POST", "/api/sample");
  const { workspace_id } = db().prepare("select workspace_id from box order by rowid desc limit 1").get() as { workspace_id: string };
  const all = <T,>(sql: string) => db().prepare(sql).all(workspace_id) as T[];
  return { boxes: all<Row>("select * from box where workspace_id = ?"), all };
}
afterEach(() => vi.useRealTimers());

test("each sample container has the schedule for its fruit and country", async () => {
  const { boxes } = await sample();
  expect(boxes).toHaveLength(7);
  for (const b of boxes) {
    const p = pairs.find((x) => x.fruit === b.fruit && x.origin === b.origin);
    expect(p, `${b.fruit} from ${b.origin} is not in the table. Look it up before you add it.`).toBeDefined();
    expect(p!.source).toMatch(/https:/);
    expect([b.number, b.schedule]).toEqual([b.number, p!.schedule]);
  }
});
test("a sample ship reaches one port at one time, from one country", async () => {
  const seen = new Map<string, string>();
  for (const b of (await sample()).boxes) {
    const trip = `${b.port} ${b.arrive} ${b.origin}`;
    expect(seen.get(b.vessel) ?? trip).toBe(trip);
    seen.set(b.vessel, trip);
  }
});
test.each(["2027-01-05T15:00Z", "2027-01-19T15:00Z", "2027-01-20T15:00Z", "2027-02-16T15:00Z", "2027-03-01T15:00Z"])("the officer decides on a working day, after the last reading, on %s", async (at) => {
  const { boxes, all } = await sample(at), b = boxes.find((x) => x.decision === "accepted")!;
  expect([b.decision_on, isWorkday(b.decision_on!)]).toEqual([b.decision_on, true]);
  const log = all<{ box_id: string; readings: string }>("select * from log where workspace_id = ?").find((l) => l.box_id === b.id)!;
  const last = JSON.parse(log.readings).at(-1)[0], docks = Date.parse(`${b.arrive}Z`) / 60000;
  expect(last).toBeLessThanOrEqual(docks);
  const said = all<{ action: string; subject: string; at: string }>("select * from audit where workspace_id = ?");
  const loaded = said.find((e) => e.action === "log.loaded" && e.subject.includes(b.number))!, decided = said.find((e) => e.action === "box.decided")!;
  expect(loaded.at < decided.at).toBe(true);
});
test("working days leave out weekends and federal holidays", () => {
  const off = ["2027-02-28", "2027-01-16", "2027-01-18", "2027-02-15", "2027-05-31", "2027-06-18", "2027-07-05", "2026-07-03", "2026-11-26", "2026-12-25", "2027-12-24", "2027-12-31", "2027-01-01"];
  const open = ["2027-01-04", "2027-01-19", "2027-03-01", "2027-02-16", "2026-12-31", "2027-07-02"];
  expect(off.filter(isWorkday)).toEqual([]);
  expect(open.filter(isWorkday)).toEqual(open);
});
test("container numbers we show belong to no owner", () => {
  const shown = scraps.flatMap((s) => s.text.match(/[A-Z]{4}\d{7}/g) ?? []);
  expect(shown).toHaveLength(1);
  for (const n of shown) { expect(n.slice(0, 4)).toBe("ZZZU"); expect(containerNumber(n).ok).toBe(true); }
});
