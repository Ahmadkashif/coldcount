import { count } from "../src/engine/count.ts";
import { findSchedule } from "../src/engine/rules.ts";
import { cases, readingsOf, T0 } from "./cases.ts";
import { addHours, lastRed } from "./simple.ts";

export function score() {
  return cases.map((c) => {
    const s = findSchedule(c.schedule ?? "T107-a")!, r = readingsOf(c);
    const got = count(r, s, T0 + c.arrive * 60);
    const h = (t: number | null) => (t === null ? null : (t - T0) / 60);
    const near = (t: number | null) => (c.finish === null ? t === null : t !== null && Math.abs(h(t)! - c.finish) <= 1);
    const strict = c.strict === undefined ? c.finish : c.strict;
    return { what: c.what, want: [c.state, c.finish, strict], got: [got.state, h(got.finish), h(got.finishStrict)],
      ok: got.state === c.state && h(got.finish) === c.finish && h(got.finishStrict) === strict,
      ours: near(got.finish), addHours: near(addHours(r, s)), lastRed: near(lastRed(r, s)), questions: strict !== c.finish };
  });
}
if (import.meta.filename === process.argv[1]) {
  const all = score(), n = (k: "ok" | "ours" | "addHours" | "lastRed") => all.filter((x) => x[k]).length;
  for (const x of all.filter((y) => !y.ok)) console.log("WRONG", x.what, "want", x.want.join(" "), "got", x.got.join(" "));
  console.log(`Finish time right, of ${all.length} hand-worked voyages:`);
  console.log(`  Coldcount                  ${n("ours")}   (state, finish and second date all right: ${n("ok")})`);
  console.log(`  Adding up cold hours       ${n("addHours")}`);
  console.log(`  Counting from last red     ${n("lastRed")}`);
  console.log(`  Voyages with an hour an officer may question: ${all.filter((x) => x.questions).length}. The two simple ways show none of them.`);
  if (n("ok") < all.length) process.exitCode = 1;
}
