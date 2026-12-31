import type { Result } from "@/engine/count";
import { dayOf } from "@/engine/words";

/** One lane for each line of the schedule: what was counted, where it broke, and where it ends. HTML, so it stays readable on a phone. */
export function Lanes({ r, arrival }: { r: Result; arrival: number | null }) {
  const from = r.first!, to = Math.max(arrival ?? 0, r.last!, ...r.lines.map((l) => l.accepted.finish ?? 0)) + 1440, x = (t: number) => `${(((t - from) / (to - from)) * 100).toFixed(2)}%`;
  const w = (a: number, b: number) => `${(((b - a) / (to - from)) * 100).toFixed(2)}%`;
  return (
    <div className="lanes">
      {arrival !== null && arrival > from && <div className="lane-ship" aria-hidden="true"><i style={{ left: x(arrival) }} className={arrival - from < (to - from) / 2 ? "early" : ""}><span>Ship docks {dayOf(arrival)}</span></i></div>}
      <ol>{r.lines.map((l) => {
        const a = l.accepted, full = a.state === "complete", ok = a.finish !== null && (full || arrival === null || a.finish <= arrival), broke = l.breaks.find((m) => m.from > (a.runs[0]?.start ?? Infinity));
        return (
          <li key={l.line.f} className={ok ? "ok" : "no"}>
            <h3>{+l.line.f.toFixed(1)} °F for {l.line.days} days</h3>
            <div className="lane" aria-hidden="true">
              {a.runs.map((u) => <b key={u.start} className={u.start === a.start ? "" : "lost"} style={{ left: x(u.start), width: w(u.start, u.done ?? u.end) }} />)}
              {a.finish !== null && a.state !== "complete" && <b className="need" style={{ left: x(r.last!), width: w(r.last!, a.finish) }} />}
              {l.breaks.filter((m) => m.from > a.runs[0]?.start).map((m) => <b key={m.from} className="hot" style={{ left: x(m.from), width: w(m.from, m.to) }} />)}
            </div>
            <p>{!a.runs.length ? "Not started: the fruit has not been cold enough for this line." : `${broke ? `Broke ${dayOf(broke.from)}, ${a.finish === null ? "and is not counting now." : "counts again. "}` : "Never broke. "}${a.finish === null ? "" : `${full ? "Was full" : "Ends"} ${dayOf(a.finish)}${full || arrival === null ? "." : ok ? ", in time." : ", too late."}`}`}</p>
          </li>
        );
      })}</ol>
    </div>
  );
}
