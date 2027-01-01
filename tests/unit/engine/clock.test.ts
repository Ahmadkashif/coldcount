import { expect, test } from "vitest";
import { clockOf, readLog } from "@/engine/read";
import { readText } from "@/engine/table";
import { clockSays } from "@/engine/words";

const file = (head: string, first = "2026-09-15,04:00", top = "") => `${top}${head},USDA1 °C,USDA2 °C,USDA3 °C\n${first},0.4,0.5,0.6\n${first.replace("04:00", "05:00")},0.4,0.5,0.6\n`;
const clock = (text: string) => { const rows = readText(text); return clockOf(rows, readLog(rows).match); };

test.each([
  ["the heading", file("Date,Time (UTC)"), "UTC"], ["GMT", file("Date GMT,Time GMT"), "UTC"], ["an offset in the heading", file("Date,Time (GMT-5)"), "UTC-5"], ["an offset with minutes", file("Date,Time (UTC+05:30)"), "UTC+5:30"], ["a short name", file("Date,Time EST"), "EST"],
  ["local time", file("Date,Local time"), "local time"], ["Spanish", file("Fecha,Hora local"), "local time"], ["a Z after the time", file("Timestamp", "2026-09-15T04:00:00Z"), "UTC"], ["an offset after the time", file("Timestamp", "2026-09-15T04:00:00-05:00"), "UTC-5"], ["a line at the top", file("Date,Time", undefined, "All times in UTC\n"), "UTC"],
  ["a clock that changes on the way", `${file("Timestamp", "2026-10-31T04:00:00-04:00")}${Array.from({ length: 60 }, (_, i) => `2026-11-${String(i % 28 + 2).padStart(2, "0")}T0${i % 10}:00:00-05:00,0.4,0.5,0.6`).join("\n")}\n`, "UTC-4 and UTC-5"],
  ["the hour it started", file("Date,Time", undefined, "Start: 2026-09-15 04:00 UTC\n"), ""],
  ["the hour it was printed", file("Date,Time", undefined, "Printed 2026-10-01 10:00 EST\n"), ""], ["nothing", file("Date,Time"), ""], ["the ship's own words", file("Date,Time", undefined, "Shipper: EST Growers, local fruit\n"), ""],
])("the file's time zone from %s", (_, text, want) => { expect(clock(text)).toBe(want); });

test("what the report says about the time zone", () => {
  expect(clockSays(["UTC"])).toBe("All times are as in the probe file, which gives them in UTC.");
  expect(clockSays([""])).toBe("All times are as in the probe file. The file doesn't say which time zone that is.");
  expect(clockSays(["UTC", "UTC"])).toBe("All times are as in the probe files, which give them in UTC.");
  expect(clockSays(["UTC", ""])).toBe("All times are as in the probe files. Some give them in UTC, and the others don't say.");
  expect(clockSays(["", "UTC", "UTC-5"])).toBe("All times are as in the probe files. Some give different time zones (UTC, UTC-5), and the others don't say, so their hours may not line up.");
  expect(clockSays(["UTC-5 and UTC-4"])).toBe("All times are as in the probe file, which gives them in UTC-5 and UTC-4.");
  expect(clockSays(["", ""])).toBe("All times are as in the probe files. The files don't say which time zone that is.");
  expect(clockSays(["UTC", "UTC-5"])).toBe("All times are as in the probe files. The files give different time zones (UTC, UTC-5), so their hours may not line up.");
});
