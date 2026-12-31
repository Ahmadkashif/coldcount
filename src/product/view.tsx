import { answer, breakAt, dayOf, deg, lineName, markWords, next, probeNames, stateName, tone, when } from "@/engine/words";
import { type Schedule, sources } from "@/engine/rules";
import type { Mark, Reading, Result } from "@/engine/count";
import { thin } from "@/engine/thin";
import type { OpenBox } from "./book";
import { Dial } from "./dial";
import { Lanes } from "./lanes";

export const spaced = (n: string) => `${n.slice(0, 4)} ${n.slice(4, 10)} ${n.slice(10)}`;

/** How much of the count is full, drawn as the logo: a ring with a leaf. */
export function Ring({ r }: { r: Result }) {
  const a = r.best?.accepted, share = a ? Math.min(1, a.minutes / (a.need + a.extraMinutes)) : 0, round = 2 * Math.PI * 21;
  return <svg viewBox="0 0 56 56" className="ring" aria-hidden="true"><circle cx="28" cy="30" r="21" className="r0" /><circle cx="28" cy="30" r="21" className="r1" strokeDasharray={`${(share * round).toFixed(1)} ${round.toFixed(1)}`} transform="rotate(-90 28 30)" /><path d="M29 10C28 3 33-.5 42 0c0 7-4 11-13 10z" /><text x="28" y="35">{a ? Math.floor(a.minutes / 1440) : 0}</text></svg>;
}
/** Loaded, counted, still to count, and the day the ship docks, on one bar. */
export function Sail({ r, arrival }: { r: Result; arrival: number | null }) {
  const a = r.best?.accepted;
  if (!a || a.start === null || a.finish === null) return <div className="sail" aria-hidden="true" />;
  const from = r.first!, to = Math.max(a.finish, arrival ?? 0) + 1440, x = (t: number) => +(((t - from) / (to - from)) * 100).toFixed(1), end = Math.min(a.finish, r.last!);
  return <div className="sail" aria-hidden="true"><i style={{ left: `${x(a.start)}%`, width: `${x(end) - x(a.start)}%` }} /><i className="rest" style={{ left: `${x(end)}%`, width: `${x(a.finish) - x(end)}%` }} />{arrival !== null && <b style={{ left: `${x(arrival)}%` }} />}</div>;
}

export function LineChart({ readings, r, line, again, arrival }: { readings: Reading[]; r: Result; line: { c: number; f: number }; again: { c: number; f: number } | null; arrival: number | null }) {
  const pts = thin(readings, 500), W = 1000, H = 300, L = 52, B = 262, T = 16, to = Math.max(r.last!, Math.min(arrival ?? 0, r.last! + 2 * 1440)), from = r.first!;
  const vals = pts.flatMap((q) => q.p.filter((v): v is number => v !== null)), lo = Math.floor(Math.min(line.c - 1, ...vals.map((v) => Math.max(v, line.c - 5)))), hi = Math.ceil(Math.min(line.c + 4, Math.max(line.c + 1, ...vals)));
  const x = (t: number) => +(L + ((t - from) / Math.max(1, to - from)) * (W - L - 8)).toFixed(1), y = (v: number) => +(B - ((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo)) * (B - T)).toFixed(1);
  const best = r.best ?? r.lines.at(-1)!, days = Math.max(1, Math.ceil((to - from) / 1440 / 12)), firstDay = Math.ceil(from / 1440);
  const band = (m: Mark, c: string) => <rect key={`${m.kind}${m.from}`} x={x(m.from) - 2} y={T} width={Math.max(5, x(m.to) - x(m.from) + 4)} height={B - T} className={c} />;
  return (
    <div className="scroll" tabIndex={0} role="region" aria-label="Chart of the readings. The same hours are in the table and the hour list.">
      <svg viewBox={`0 0 ${W} ${H}`} className="line" aria-hidden="true">
        {best.breaks.map((m) => band(m, "warmband"))}{best.questions.map((m) => band(m, "askband"))}
        {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((v) => <g key={v}><path d={`M${L} ${y(v)}H${W - 8}`} className="grid" /><text x="4" y={y(v) + 4} className="soft">{v} °C</text></g>)}
        {Array.from({ length: Math.floor((to / 1440 - firstDay) / days) + 1 }, (_, i) => (firstDay + i * days) * 1440).map((t) => <text key={t} x={Math.min(x(t), W - 50)} y={H - 14} className="soft">{dayOf(t)}</text>)}
        {pts[0].p.map((_, k) => { let d = "", up = true; for (const q of pts) { const v = q.p[k]; if (v == null) { up = true; continue; } d += `${up || q.hole ? "M" : "L"}${x(q.t)} ${y(v)}`; up = false; } return <path key={k} d={d} className={`d-trace p${(k % 4) + 1}`} />; })}
        <path d={`M${L} ${y(line.c)}H${W - 8}`} className="cap" /><text x={W - 12} y={y(line.c) - 6} textAnchor="end" className="capt">{again ? "Starts at" : "Limit"} {lineName(line)}</text>
        {again && <><path d={`M${L} ${y(again.c)}H${W - 8}`} className="cap" /><text x={W - 12} y={y(again.c) - 6} textAnchor="end" className="capt">Counts again over {lineName(again)}</text></>}
      </svg>
    </div>
  );
}

const rows = (list: Mark[], what: string) => list.map((m) => <tr key={`${m.kind}${m.from}`}><td>{when(m.from)}</td><td>{when(m.to)}</td><td>{markWords(m)}</td><td>{what}</td></tr>);
/** Everything the readings say about one container. The owner's page and the page behind a link both show it. */
export function CountView({ o, shared }: { o: OpenBox; shared?: boolean }) {
  const { result: r, schedule: s } = o, said = answer(r, s), todo = next(r), w = o.watch, asked = r.best?.questions ?? [], hot = r.lines[0].breaks;
  return (
    <>
      <div className="count">
        {o.readings.length > 0 && <Dial readings={o.readings} result={r} schedule={s} arrival={o.arrival} label={`${stateName[r.state]}. ${said.headline}`} />}
        <div className="stack">
          <p className={`answer tone ${tone[r.state]}`}>{said.headline}</p>
          <p className="lead">{said.because}</p>
          {w && r.state !== "complete" && <p>Warmest now: {probeNames([w.probe])} at {deg(w.now)}, {w.room >= 0 ? `${deg(w.room)} under` : `${deg(-w.room)} over`} the {lineName(breakAt(s, o.line))} limit.{w.hours !== null && w.hours < 96 && <b> It rose {deg(w.perDay)} in the last day. At that pace it passes it in {Math.round(w.hours)} hours.</b>}</p>}
          {!shared && todo.length > 0 && <div><h2 style={{ fontSize: "1.15rem", marginBottom: ".4rem" }}>What to do now</h2><ul>{todo.map((t) => <li key={t}>{t}</li>)}</ul></div>}
          {r.warnings.map((t) => <p key={t} role="alert">{t}</p>)}
        </div>
      </div>
      {o.readings.length > 0 && <>
        <section aria-labelledby="lines"><h2 id="lines">Every line of {s.id}</h2><Lanes r={r} arrival={o.arrival} /><ScheduleSource s={s} /></section>
        <section aria-labelledby="readings"><h2 id="readings">The readings</h2>
          <ul className="key">{o.readings[0].p.map((_, k) => <li key={k} className={`p${(k % 4) + 1}`}>Probe {k + 1}</li>)}</ul>
          <LineChart readings={o.readings} r={r} line={o.line} again={s.extend ? breakAt(s, o.line) : null} arrival={o.arrival} />
          {hot.length + asked.length > 0
            ? <div className="scroll" tabIndex={0} role="region" aria-label="Hours to look at"><table><caption className="vh">Hours to look at</caption><thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">What the file shows</th><th scope="col">What it means</th></tr></thead><tbody>{rows(hot.slice(0, 30), `Over the ${lineName(breakAt(s, r.lines[0].line))} limit`)}{rows(asked.slice(0, 30), "An officer may ask about it")}</tbody></table></div>
            : <p>No hour is over the limit, missing or jumping.</p>}
          {hot.length + asked.length > 60 && <p>The rest is in the hour list.</p>}
          {o.clashes.length > 0 && <p>{o.clashes.length} readings differ between your files. The warmer one is used.</p>}
          <p className="quiet">{o.readings.length} readings, {when(r.first!)} to {when(r.last!)}, on the file&apos;s own clock. {o.corrected ? "Ice bath readings are taken off." : "No ice bath reading was taken off."}</p>
        </section></>}
    </>
  );
}
export const ScheduleSource = ({ s }: { s: Schedule }) => <p className="quiet">Lines from {s.source.map((k, i) => <span key={k}>{i > 0 && " and "}<a href={sources[k].url}>{sources[k].name}</a></span>)}. {s.source.every((k) => sources[k].kind !== "official") && "This is a copy, not the government's own page, so compare it with your import permit. "}Only an authorized officer can declare a treatment complete.</p>;
