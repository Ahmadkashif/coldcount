import { expect, test } from "vitest";
import { correct, join, number, readLog } from "@/engine/read";
import { readText, readXlsx, writeXlsx } from "@/engine/table";

const at = (s: string) => Date.parse(s + "Z") / 60000;
const read = (text: string, given = {}) => readLog(readText(text), given);

test("a plain file with commas, ISO dates and supply air left out", () => {
  const x = read("Date,Time,Supply (C),Return (C),USDA 1 (C),USDA 2 (C),USDA 3 (C)\n2026-09-01,00:00,0.1,0.9,0.5,0.6,0.7\n2026-09-01,01:00,0.1,0.9,0.5,0.6,0.8\n");
  expect(x.ask).toEqual([]);
  expect(x.match).toMatchObject({ date: 0, time: 1, probes: [4, 5, 6], unit: "C" });
  expect(x.readings).toEqual([{ t: at("2026-09-01T00:00"), p: [0.5, 0.6, 0.7] }, { t: at("2026-09-01T01:00"), p: [0.5, 0.6, 0.8] }]);
  expect(x.everyMinutes).toBe(60);
});
test("semicolons, decimal commas, Spanish headings, day first", () => {
  const x = read("Contenedor;CSQU3054383\nFecha y hora;Suministro;Retorno;Sonda 1;Sonda 2;Sonda 3\n12/09/2026 23:00;0,1;0,8;0,5;0,6;1,1\n13/09/2026 00:00;0,1;0,8;0,5;0,6;1,2\n");
  expect(x.ask).toEqual([]);
  expect(x.match).toMatchObject({ order: "dmy", unit: "C", probes: [3, 4, 5] });
  expect(x.readings[1]).toEqual({ t: at("2026-09-13T00:00"), p: [0.5, 0.6, 1.2] });
  expect(x.why.unit).toContain("frozen");
});
test("a printed report in °F with the date as a heading", () => {
  const x = read(`Raw Data Report for CSQU3054383
Temperature Units: Fahrenheit
Time      SP      Sup     Ret     USDA1   USDA2   USDA3
Sep 01, 2026
22:00     33.0    32.1    33.9    33.1    33.2    33.4
23:00     33.0    32.1    33.9    33.1    33.2    33.5
Sep 02, 2026
00:00     33.0    32.1    33.9    33.1    ----    33.5
`);
  expect(x.ask).toEqual([]);
  expect(x.match.unit).toBe("F");
  expect(x.readings.map((r) => r.t)).toEqual([at("2026-09-01T22:00"), at("2026-09-01T23:00"), at("2026-09-02T00:00")]);
  expect(x.readings[0].p[0]).toBeCloseTo(0.6111, 3);
  expect(x.readings[2].p[1]).toBeNull();
});
test("month first is found from dates that don't exist the other way", () => {
  expect(read("Date Time,Probe 1,Probe 2,Probe 3\n9/14/2026 1:00 PM,0.5,0.5,0.5\n9/14/2026 2:00 PM,0.5,0.5,0.5\n")).toMatchObject({ ask: [], match: { order: "mdy" }, readings: [{ t: at("2026-09-14T13:00") }, { t: at("2026-09-14T14:00") }] });
});
test("both orders exist: the one without month-long jumps is used", () => {
  const x = read("Date,Time,Probe 1,Probe 2,Probe 3\n02/09/2026,23:00,0.5,0.5,0.5\n03/09/2026,00:00,0.5,0.5,0.5\n");
  expect(x.match.order).toBe("dmy");
  expect(x.why.order).toContain("jumps by months");
});
test("one day only: the order is asked, not guessed", () => {
  const text = "Date,Time,Probe 1,Probe 2,Probe 3\n02/09/2026,22:00,0.5,0.5,0.5\n02/09/2026,23:00,0.5,0.5,0.5\n";
  expect(read(text)).toMatchObject({ ask: ["order"], readings: [] });
  expect(read(text, { order: "mdy" }).readings[0].t).toBe(at("2026-02-09T22:00"));
});
test("a unit that could be either is asked", () => {
  const text = "Date,Time,Probe 1,Probe 2,Probe 3\n2026-09-01,22:00,20,20,20\n2026-09-01,23:00,19.8,20,20\n";
  expect(read(text).ask).toEqual(["unit"]);
  expect(read(text, { unit: "C" }).readings[0].p[0]).toBe(20);
});
test("columns with odd names are asked, then matched by hand", () => {
  const text = "when,A,B,C\n2026-09-01 22:00,0.5,0.6,0.7\n2026-09-01 23:00,0.5,0.6,0.7\n";
  expect(read(text).ask).toContain("columns");
  expect(read(text, { header: 0, date: 0, probes: [1, 2, 3] })).toMatchObject({ ask: [], readings: [{ p: [0.5, 0.6, 0.7] }, {}] });
});
test("bad rows are listed with their row number", () => {
  const x = read("Date,Time,Probe 1,Probe 2,Probe 3\n2026-09-01,22:00,0.5,0.6,0.7\n2026-09-01,,0.5,0.6,0.7\n2026-02-30,01:00,0.5,0.6,0.7\n2026-09-01,22:00,0.5,0.6,0.9\n");
  expect(x.skipped).toEqual([{ row: 3, why: "no time" }, { row: 4, why: "that date doesn't exist" }, { row: 5, why: "same time as another row, the warmer reading was kept" }]);
  expect(x.readings).toEqual([{ t: at("2026-09-01T22:00"), p: [0.5, 0.6, 0.9] }]);
});
test("Excel files with real Excel dates", () => {
  const day = 46266; // 2026-09-01
  const rows = readXlsx(writeXlsx([{ name: "Log", rows: [["Date Time", "USDA1", "USDA2", "USDA3"], [day + 0.5, 0.5, 0.6, 0.7], [day + 13 / 24, 0.5, 0.6, 0.7]] }]))[0].rows;
  expect(readLog(rows).readings.map((r) => r.t)).toEqual([at("2026-09-01T12:00"), at("2026-09-01T13:00")]);
});
test("numbers", () => {
  expect(["1,2", "-0.5", "0.5 °C", "", "----", "OPEN", "33.8F", "1.234,5"].map(number)).toEqual([1.2, -0.5, 0.5, null, null, null, 33.8, null]);
});
test("a file that isn't a log", () => { expect(read("hello\nworld").ask).toContain("columns"); expect(readLog([]).ask).toContain("columns"); });
test("joining: repeated hours count once, and the warmer of two answers is kept", () => {
  const x = join([[{ t: 0, p: [0.5, 0.5, 0.5] }, { t: 60, p: [0.5, null, 0.5] }], [{ t: 60, p: [0.7, 0.6, 0.5] }, { t: 120, p: [0.5, 0.5, 0.5] }]]);
  expect(x.readings).toEqual([{ t: 0, p: [0.5, 0.5, 0.5] }, { t: 60, p: [0.7, 0.6, 0.5] }, { t: 120, p: [0.5, 0.5, 0.5] }]);
  expect(x).toMatchObject({ repeated: 1, clashes: [{ t: 60, probe: 0, kept: 0.7, other: 0.5 }] });
});
test("ice bath: what a probe read at 0 °C comes off", () => {
  expect(correct([{ t: 0, p: [1.2, 1, null] }], [0.1, -0.2, 0])).toEqual([{ t: 0, p: [1.1, 1.2, null] }]);
});

test("the date heading may hold a comma, and every scrap on the home page is read", async () => {
  const { scraps } = await import("../../../src/product/demo.ts");
  const last = scraps.map((s) => { const got = readLog(readText(s.text)); expect(got.ask).toEqual([]); return got.readings.at(-1)!; });
  expect(last.map((r) => new Date(r.t * 60000).toISOString().slice(0, 16))).toEqual(["2026-09-08T16:00", "2026-09-29T00:00", "2026-09-14T06:00"]);
  expect(last[2].p[0]).toBeCloseTo(0.556, 2);
});
