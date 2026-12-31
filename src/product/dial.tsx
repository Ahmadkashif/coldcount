import type { Result } from "@/engine/count";
import type { Reading } from "@/engine/count";
import type { Schedule } from "@/engine/rules";
import { thin } from "@/engine/thin";

const C = 220, IN = 62, OUT = 172, RIM = 193, TAU = Math.PI * 2, OPEN = 0.075;
const n1 = (n: number) => n.toFixed(1);
const at = (r: number, a: number) => [C + r * Math.sin(a), C - r * Math.cos(a)] as const;
const xy = (r: number, a: number) => at(r, a).map(n1).join(" ");
const arc = (r: number, a: number, b: number) => `M${xy(r, a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${xy(r, b)}`;

/**
 * The voyage on a round chart, as the recorders on reefers used to draw it. One turn is the trip, the middle is cold, further out is warmer.
 * The rim is the count: filled for days counted, open for days still needed.
 */
export function Dial({ readings, result, schedule, arrival, points = 360, label, pen = true, ends }: { readings: Reading[]; result: Result; schedule: Schedule; arrival: number | null; points?: number; label?: string; pen?: boolean; ends?: number }) {
  const from = result.first ?? 0, last = result.last ?? from;
  const to = Math.max(ends ?? 0, last, arrival ?? 0, result.finish ?? 0) + 720;
  const a = (t: number) => (OPEN + ((t - from) / Math.max(1, to - from)) * (1 - 2 * OPEN)) * TAU;
  const caps = schedule.lines.map((l) => l.c), cold = Math.min(-0.3, Math.min(...caps) - 1.2), warm = Math.max(...caps) + 0.9;
  const r = (c: number) => IN + ((Math.min(Math.max(c, cold), warm) - cold) / (warm - cold)) * (OUT - IN);
  const pts = thin(readings, points), best = result.best, runs = best?.accepted.runs ?? [];
  const days = Math.floor((to - from) / 1440), start = best?.accepted.start ?? null;
  const hot = (best ?? result.lines[0])?.breaks ?? [];
  const tip = pts.at(-1);
  return (
    <svg viewBox="0 0 440 440" className="dial" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <circle cx={C} cy={C} r="216" className="d-case" /><circle cx={C} cy={C} r="204" className="d-paper" />
      {Array.from({ length: days + 1 }, (_, i) => { const t = a(from + i * 1440); return <g key={i}><path d={`M${xy(IN - 8, t)}L${xy(OUT + 4, t)}`} className="d-day" />{i > 0 && (days < 26 ? i % 2 === 0 : i % 4 === 0) && <text x={n1(at(IN - 19, t)[0])} y={n1(at(IN - 19, t)[1] + 4)} className="d-num">{i}</text>}</g>; })}
      {schedule.lines.map((l) => <g key={l.f}><path d={arc(r(l.c), a(from), a(to))} className={`d-cap${best?.line === l ? " on" : ""}`} /></g>)}
      {pts[0]?.p.map((_, k) => {
        let d = "", up = true;
        for (const q of pts) { const v = q.p[k]; if (v === null || v === undefined) { up = true; continue; } d += `${up || q.hole ? "M" : "L"}${xy(r(v), a(q.t))}`; up = false; }
        return <path key={k} d={d} className={`d-trace p${(k % 4) + 1}`} />;
      })}
      <path d={arc(RIM, a(from), a(to))} className="d-rim" />
      {start !== null && result.finish !== null && <path d={arc(RIM, a(start), a(result.finish))} className="d-need" />}
      {runs.map((u) => <path key={u.start} d={arc(RIM, a(u.start), Math.max(a(u.start) + 0.004, a(u.done ?? u.end)))} className={`d-run${u.start === start ? "" : " lost"}`} />)}
      {hot.filter((m) => m.from > (runs[0]?.start ?? Infinity)).map((m) => <path key={m.from} d={arc(RIM, a(m.from) - 0.012, a(m.to) + 0.012)} className="d-hot" />)}
      {result.finish !== null && <path d={`M${xy(RIM - 14, a(result.finish))}L${xy(RIM + 14, a(result.finish))}`} className="d-done" />}
      {arrival !== null && arrival > from && <g transform={`translate(${n1(at(RIM, a(arrival))[0])} ${n1(at(RIM, a(arrival))[1])})`} className="d-ship"><circle r="15" /><path d="M-9 1h18l-3 6h-12zM-5 -1v-5h4v5M1 -1v-3h4v3" /></g>}
      {schedule.lines.map((l) => <text key={l.f} x={C} y={n1(C - r(l.c) + 4)} className={`d-lab${best?.line === l ? " on" : ""}`}>{+l.f.toFixed(1)} °F</text>)}
      {pen && tip && <g className="d-pen"><path d={`M${xy(IN - 34, a(tip.t))}L${xy(OUT + 6, a(tip.t))}`} />{tip.p.map((v, k) => (v === null ? null : <circle key={k} cx={n1(at(r(v), a(tip.t))[0])} cy={n1(at(r(v), a(tip.t))[1])} r="5" className={`p${(k % 4) + 1}`} />))}</g>}
      <circle cx={C} cy={C} r="9" className="d-hub" />
    </svg>
  );
}
