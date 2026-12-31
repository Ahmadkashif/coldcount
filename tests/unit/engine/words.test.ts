import { expect, test } from "vitest";
import { schedules } from "@/engine/rules";
import { breakAt, deg, lineName } from "@/engine/words";

test("the citrus schedule names 34 °F as the temperature that breaks a count, not the 31 °F that starts it", () => {
  const e = schedules.find((s) => s.id === "T107-e")!, a = schedules.find((s) => s.id === "T107-a")!;
  expect(lineName(e.lines[0])).toContain("31 °F");
  expect(lineName(breakAt(e, e.lines[0]))).toBe("34 °F (1.11 °C)");
  expect(breakAt(a, a.lines[0])).toBe(a.lines[0]);
});

test("every limit reads the same everywhere and is never shown warmer than it is counted", () => {
  const limits = schedules.flatMap((s) => [...s.lines, ...(s.extend ? [breakAt(s, s.lines[0])] : [])]);
  expect(limits.length).toBeGreaterThan(20);
  for (const l of limits) {
    expect(parseFloat(deg(l.c)), `${l.f} °F`).toBe(l.c);
    expect(lineName(l)).toContain(`(${deg(l.c)})`);
  }
  // The rule prints 31 °F as -0.55 °C. One decimal once turned it into -0.6 on one page.
  expect(deg(schedules.find((s) => s.id === "T107-e")!.lines[0].c)).toBe("-0.55 °C");
});
