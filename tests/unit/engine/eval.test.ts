import { expect, it } from "vitest";
import { score } from "../../../eval/score.ts";
import { compared } from "../../../src/product/compared.ts";
it("matches all 40 hand-worked voyages, and the published comparison is still true", () => {
  const all = score(), n = (k: "ours" | "addHours" | "lastRed") => all.filter((x) => x[k]).length;
  expect(all.filter((x) => !x.ok)).toEqual([]);
  expect({ of: all.length, ours: n("ours"), addHours: n("addHours"), lastRed: n("lastRed") }).toEqual(compared);
});
