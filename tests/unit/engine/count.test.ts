import { expect, test } from "vitest";
import { score } from "../../../eval/score";
import { cases, readingsOf, T0 } from "../../../eval/cases";
import { count, countLine, watch } from "@/engine/count";
import { findSchedule, mismatch, schedules, sources } from "@/engine/rules";
import { containerNumber } from "@/engine/container";

const a = findSchedule("T107-a")!, e = findSchedule("T107-e")!;
const flat = (n: number, v: number, from = 0) => Array.from({ length: n }, (_, i) => ({ t: T0 + (from + i) * 60, p: [v, v, v] }));

test.each(score())("voyage: $what", (x) => { expect(x.got).toEqual(x.want); });
test("beats both simple ways on the finish time", () => {
  const s = score(), n = (k: "ours" | "addHours" | "lastRed") => s.filter((x) => x[k]).length;
  expect([s.length, n("ours")]).toEqual([40, 40]);
  expect(Math.max(n("addHours"), n("lastRed"))).toBeLessThan(35);
});
test("a break keeps its hours, probe and worst reading", () => {
  const r = readingsOf(cases[8]), l = countLine(r, a, a.lines[0]);
  expect(l.breaks).toEqual([{ kind: "hot", from: T0 + 122 * 60, to: T0 + 123 * 60, probes: [2], worst: 1.4 }]);
  expect(l.accepted.runs).toHaveLength(2);
});
test("the order of the readings in the file doesn't matter, and the input is left alone", () => {
  const r = flat(400, 0.5).reverse(), copy = structuredClone(r);
  expect(count(r, a, null).state).toBe("complete");
  expect(r).toEqual(copy);
});
test("no readings, and no arrival date", () => {
  expect(count([], a, null)).toMatchObject({ state: "nodata", finish: null });
  expect(count(flat(10, 0.5), a, null)).toMatchObject({ state: "ontime", spare: null });
});
test("three probes that never all answer can't start a count", () => {
  expect(count(flat(400, 0.5).map((r) => ({ ...r, p: [0.5, 0.5, null] })), a, null).state).toBe("waiting");
});
test("the warmest probe, its room and its pace", () => {
  const r = Array.from({ length: 49 }, (_, i) => ({ t: T0 + i * 60, p: [0.2, 0.2, 0.3 + i * 0.01] }));
  const w = watch(r, a.lines[0], a)!;
  expect(w.probe).toBe(2);
  expect(w.perDay).toBeCloseTo(0.24);
  expect(w.room).toBeCloseTo(0.33);
  expect(w.hours).toBeCloseTo(33);
  expect(watch(flat(49, 0.5), a.lines[0], a)!.hours).toBeNull();
});
test("T107-e keeps going between 31.5 and 34 °F but can't start there", () => {
  expect(count(flat(100, 0.5), e, null).state).toBe("waiting");
});
test("every schedule line gets longer as it gets warmer, and °C matches °F", () => {
  for (const s of schedules) {
    s.source.forEach((id) => expect(sources[id].url).toMatch(/^https:/));
    s.lines.forEach((l, i) => {
      expect(Math.abs((l.f - 32) / 1.8 - l.c)).toBeLessThan(0.007);
      if (i) { expect(l.f).toBeGreaterThan(s.lines[i - 1].f); expect(l.days).toBeGreaterThan(s.lines[i - 1].days); }
    });
  }
});
test("warns when the schedule isn't printed for the fruit or the origin", () => {
  expect(mismatch(a, "Blueberry", "Peru")).toBeNull();
  expect(mismatch(a, "Orange", "Spain")).toBeNull();
  expect(mismatch(e, "Blueberry", "South Africa")).toContain("doesn't list blueberry");
  expect(mismatch(findSchedule("T107-a-2")!, "Orange", "Peru")).toContain("only for fruit from Australia");
});
test("container numbers", () => {
  expect(containerNumber("csqu 305438-3")).toEqual({ number: "CSQU3054383", ok: true });
  expect(containerNumber("CSQU3054384").ok).toBe(false);
  expect(containerNumber("ABC").ok).toBe(false);
});
