import { limits, type Line, type Schedule } from "./rules.ts";

/** t is minutes since 1970 on the logger's own clock. Temperatures are °C, null when the probe gave nothing. */
export type Reading = { t: number; p: (number | null)[] };
export type Kind = "hot" | "gap" | "jump" | "missing";
/** Something that broke the count, or that an officer may question. */
export type Mark = { kind: Kind; from: number; to: number; probes: number[]; worst: number | null };
export type Run = { start: number; end: number; extraMinutes: number; done: number | null };
export type Tally = { state: "complete" | "counting" | "waiting"; start: number | null; finish: number | null; minutes: number; need: number; extraMinutes: number; runs: Run[] };
export type LineResult = { line: Line; accepted: Tally; strict: Tally; breaks: Mark[]; questions: Mark[] };
export type State = "nodata" | "waiting" | "ontime" | "ask" | "late" | "complete" | "completeAsk";
export type Result = {
  state: State;
  /** The line that finishes first if the officer accepts every question, and the one if not. */
  best: LineResult | null; bestStrict: LineResult | null;
  finish: number | null; finishStrict: number | null;
  /** Minutes between the finish and arrival. Negative is late. */
  spare: number | null; spareStrict: number | null;
  lines: LineResult[]; first: number | null; last: number | null; probes: number; warnings: string[];
};

const E = 1e-6, DAY = 1440, GAP = limits.gapMinutes.value + 1;
/** The printed °C and the exact °F differ in the third decimal. The looser one counts, so a file in either unit gets its own printed limit. */
const top = (c: number, f: number) => Math.max(c, (f - 32) / 1.8) + E;

const add = (list: Mark[], m: Mark, joined: boolean) => {
  const last = list.at(-1);
  if (joined && last && last.kind === m.kind) {
    last.to = m.to; last.probes = [...new Set([...last.probes, ...m.probes])].sort();
    if (m.worst !== null) last.worst = last.worst === null ? m.worst : Math.max(last.worst, m.worst);
  } else list.push(m);
};

/** The reading about one hour before i, or -1. Files may log every 15 minutes. */
function hourBefore(r: Reading[], i: number) {
  let best = -1;
  for (let j = i - 1; j >= 0 && r[i].t - r[j].t <= 75; j--) if (r[i].t - r[j].t >= 45 && (best < 0 || Math.abs(r[i].t - r[j].t - 60) < Math.abs(r[i].t - r[best].t - 60))) best = j;
  return best;
}

export function countLine(r: Reading[], s: Schedule, line: Line): LineResult {
  const start = top(line.c, line.f), x = s.extend;
  const stay = x ? top(x.voidC, x.voidF) : start, over = x ? top(x.overC, x.overF) : Infinity;
  const need = line.days * DAY;
  const breaks: Mark[] = [], questions: Mark[] = [];
  const empty = (): Tally => ({ state: "waiting", start: null, finish: null, minutes: 0, need, extraMinutes: 0, runs: [] });
  const accepted = empty(), strict = empty();
  type Open = { start: number; warm: number[] };
  let a: Open | null = null, b: Open | null = null;

  const extra = (o: Open) => {
    if (!x) return 0;
    const inside = o.warm.filter((t) => t < o.start + need);
    // "Each day or part of a day" can mean days from the start or calendar days. The larger number is the safe one.
    const n = Math.max(new Set(inside.map((t) => Math.floor((t - o.start) / DAY))).size, new Set(inside.map((t) => Math.floor(t / DAY))).size);
    return n * x.hours * 60;
  };
  const close = (tally: Tally, o: Open | null, end: number) => {
    if (!o) return;
    const extraMinutes = extra(o), full = o.start + need + extraMinutes;
    tally.runs.push({ start: o.start, end, extraMinutes, done: end >= full ? full : null });
  };

  for (let i = 0; i < r.length; i++) {
    const { t, p } = r[i], before = r[i - 1];
    const read = p.flatMap((v, n) => (v === null ? [] : [{ n, v }]));
    const hot = read.filter(({ v }) => v > stay);
    const lost = p.flatMap((v, n) => (v === null ? [n] : []));
    const whole = lost.length === 0 && read.length >= limits.minProbes.value;
    const cold = whole && read.every(({ v }) => v <= start);

    if (hot.length) {
      if (a) { close(accepted, a, before.t); add(breaks, { kind: "hot", from: t, to: t, probes: hot.map((h) => h.n), worst: Math.max(...hot.map((h) => h.v)) }, false); }
      else if (breaks.length) add(breaks, { kind: "hot", from: t, to: t, probes: hot.map((h) => h.n), worst: Math.max(...hot.map((h) => h.v)) }, breaks.at(-1)!.to === before?.t);
      if (b) close(strict, b, before.t);
      a = b = null;
      continue;
    }
    if (a) {
      let asked = false;
      if (t - before.t > GAP) { add(questions, { kind: "gap", from: before.t, to: t, probes: [], worst: null }, false); asked = true; }
      if (!whole) { add(questions, { kind: "missing", from: t, to: t, probes: lost, worst: null }, questions.at(-1)?.to === before.t); asked = true; }
      const j = hourBefore(r, i);
      if (j >= 0 && r[j].t >= a.start) {
        const jumped = read.filter(({ n, v }) => r[j].p[n] !== null && Math.abs(v - r[j].p[n]!) > limits.jumpC.value + 1e-4);
        if (jumped.length) {
          const size = Math.max(...jumped.map(({ n, v }) => Math.abs(v - r[j].p[n]!)));
          const last = questions.at(-1);
          add(questions, { kind: "jump", from: r[j].t, to: t, probes: jumped.map((q) => q.n), worst: size }, last?.kind === "jump" && last.to >= r[j].t && last.to >= before.t);
          asked = true;
        }
      }
      if (asked && b) { close(strict, b, before.t); b = null; }
      if (!asked && !b && cold) b = { start: t, warm: [] };
      // After a gap or a jump the reading itself can start a new strict count, if every probe is there.
      if (asked && whole && cold) b = { start: t, warm: [] };
    } else if (cold) { a = { start: t, warm: [] }; b = { start: t, warm: [] }; }
    if (read.some(({ v }) => v > over)) { a?.warm.push(t); b?.warm.push(t); }
  }
  const last = r.at(-1)?.t ?? 0;
  for (const [tally, open] of [[accepted, a], [strict, b]] as const) {
    close(tally, open, last);
    const done = tally.runs.find((run) => run.done !== null);
    const now = done ?? (open ? tally.runs.at(-1) : undefined);
    if (!now) continue;
    tally.state = done ? "complete" : "counting";
    tally.start = now.start;
    tally.extraMinutes = now.extraMinutes;
    tally.finish = now.start + need + now.extraMinutes;
    tally.minutes = Math.min(now.end - now.start, need + now.extraMinutes);
  }
  return { line, accepted, strict, breaks, questions };
}

const earliest = (lines: LineResult[], which: "accepted" | "strict") => lines.filter((l) => l[which].finish !== null)
  .sort((x, y) => +(y[which].state === "complete") - +(x[which].state === "complete") || x[which].finish! - y[which].finish!)[0] ?? null;

/** Counts every line of the schedule side by side. `arrival` is in the same clock as the readings. */
export function count(readings: Reading[], s: Schedule, arrival: number | null): Result {
  const r = [...readings].sort((x, y) => x.t - y.t);
  const probes = Math.max(0, ...r.map((x) => x.p.length));
  const warnings: string[] = [];
  const lines = s.lines.map((l) => countLine(r, s, l));
  const base = { lines, first: r[0]?.t ?? null, last: r.at(-1)?.t ?? null, probes, warnings };
  if (!r.length) return { ...base, state: "nodata", best: null, bestStrict: null, finish: null, finishStrict: null, spare: null, spareStrict: null };
  if (probes < limits.minProbes.value) warnings.push(`The file has ${probes} pulp ${probes === 1 ? "probe" : "probes"}. The rule asks for at least ${limits.minProbes.value}, so no count can start.`);
  const best = earliest(lines, "accepted"), bestStrict = earliest(lines, "strict");
  const shortest = Math.min(...s.lines.map((l) => l.days)) * DAY;
  const waitFrom = r.at(-1)!.t;
  // With no count running, the best that can happen is that every probe gets cold right after the last reading.
  const finish = best?.accepted.finish ?? (probes < limits.minProbes.value ? null : waitFrom + shortest);
  const finishStrict = bestStrict?.strict.finish ?? (probes < limits.minProbes.value ? null : waitFrom + shortest);
  const spare = arrival === null || finish === null ? null : arrival - finish;
  const spareStrict = arrival === null || finishStrict === null ? null : arrival - finishStrict;
  const state: State = bestStrict?.strict.state === "complete" ? "complete"
    : best?.accepted.state === "complete" ? "completeAsk"
    : spare !== null && spare < 0 ? "late"
    : !best ? "waiting"
    : spareStrict !== null && spareStrict < 0 ? "ask" : "ontime";
  return { ...base, state, best, bestStrict, finish, finishStrict, spare, spareStrict };
}

export type Watch = { probe: number; now: number; room: number; perDay: number; hours: number | null };
/** The warmest probe now, how far it is from the limit in use, and how fast it moved over the last day. */
export function watch(r: Reading[], line: Line, s: Schedule): Watch | null {
  const last = r.at(-1);
  if (!last) return null;
  const { v, n } = last.p.reduce<{ v: number; n: number }>((m, x, i) => (x !== null && x > m.v ? { v: x, n: i } : m), { v: -Infinity, n: -1 });
  if (n < 0) return null;
  const limit = s.extend ? s.extend.voidC : line.c;
  const from = r.find((x) => x.t >= last.t - DAY && x.p[n] !== null)!;
  const days = (last.t - from.t) / DAY;
  const perDay = days >= 0.5 ? (v - from.p[n]!) / days : 0;
  const room = limit - v;
  return { probe: n, now: v, room, perDay, hours: perDay >= 0.05 && room > 0 ? (room / perDay) * 24 : null };
}
