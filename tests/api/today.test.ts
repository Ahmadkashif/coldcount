import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import { usage } from "@/server/plans";
import { file, form, loaded, newBox } from "./box";
import { type Person, signUp } from "./helpers";

// The report's own words, as they are drawn in the PDF.
const drawn = vi.hoisted(() => ({ reports: [] as { madeOn: string; clocks: (string | null)[] }[] }));
vi.mock("@/engine/report", async (real) => { const m = await real<typeof import("@/engine/report")>(); return { ...m, reportPdf: (x: Parameters<typeof m.reportPdf>[0]) => { drawn.reports.push(x); return m.reportPdf(x); } }; });
beforeEach(() => { drawn.reports = []; });
afterEach(() => { vi.useRealTimers(); });
const clock = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
const zone = (p: Person, name: string) => p.ok("PUT", "/api/workspace/zone", { zone: name });
const made = (p: Person) => db().prepare("select p.made_on, f.name from paper p join file f on f.id = p.file_id where p.workspace_id = ? order by p.rowid desc").get(p.ws) as { made_on: string; name: string };

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "2027-01-15"]])("%s: a report carries the day it was made there, and keeps it", async (name, now, day) => {
  clock(now); const p = await signUp(); await zone(p, name); const { id, number } = await loaded(p), before = await p.ok("GET", "/api/boxes");
  await p.ok("POST", `/api/boxes/${id}/papers`); expect(drawn.reports[0]!.madeOn).toBe(day); expect(made(p)).toEqual({ made_on: day, name: `${number}-count-${day}.pdf` });
  await zone(p, name === "Asia/Tokyo" ? "America/New_York" : "Asia/Tokyo"); expect(made(p).made_on, "a new zone moves no saved day").toBe(day);
  expect(await p.ok("GET", "/api/boxes"), "the readings and the count stay as the file has them").toEqual(before);
});

test("the containers of a month are counted by the month there", async () => {
  clock("2027-02-01T02:00:00Z"); const p = await signUp(), used = () => usage(p.ws).find((u) => u.name === "containers")!.used;
  // The database writes the time of a new row by its own clock, so the test sets it.
  await p.ok("POST", "/api/boxes", newBox()); db().prepare("update box set created_at = ? where workspace_id = ?").run(new Date().toISOString(), p.ws); expect(used()).toBe(1);
  vi.setSystemTime(new Date("2027-02-01T12:00:00Z")); expect(used(), "added on January 31 in New York").toBe(0);
  await zone(p, "Asia/Tokyo"); expect(used(), "the same hour was February 1 in Tokyo").toBe(1);
});

test("the report says which time zone the file gives, and reads an older file again", async () => {
  const p = await signUp(), { box } = await p.ok("POST", "/api/boxes", newBox()), text = file(200).replace("Date,Time,", "Date,Time (UTC),"), clocks = async () => { await p.ok("POST", `/api/boxes/${box.id}/papers`); return drawn.reports.at(-1)!.clocks; };
  const { log } = await p.ok("POST", `/api/boxes/${box.id}/logs`, form(text, { save: "1" })); expect(await clocks()).toEqual(["UTC"]);
  db().prepare("update log set clock = null where id = ?").run(log.id); expect(await clocks(), "loaded before we kept this").toEqual(["UTC"]);
  const quiet = await loaded(p); await p.ok("POST", `/api/boxes/${quiet.id}/papers`); expect(drawn.reports.at(-1)!.clocks).toEqual([""]);
});
