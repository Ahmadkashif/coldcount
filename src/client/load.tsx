"use client";
import { type FormEvent, useRef, useState } from "react";
import type { Summary } from "@/product/logs";
import { deg } from "@/engine/words";
import { send } from "./send";

type Pick = { header?: number; date?: number | null; time?: number | null; probes?: number[]; unit?: "C" | "F" | null; order?: "dmy" | "mdy" | null };
export function LoadLog({ box, ice }: { box: string; ice: boolean }) {
  const [look, setLook] = useState<Summary | null>(null), [pick, setPick] = useState<Pick>({}), [busy, setBusy] = useState(false), [error, setError] = useState(""), [name, setName] = useState("");
  const form = useRef<HTMLFormElement>(null), found = useRef<HTMLHeadingElement>(null);
  const turn = useRef(0);
  async function ask(p: Pick, save = false) {
    const mine = ++turn.current, first = !look;
    setBusy(true); setError(""); setPick(p);
    try {
      const f = new FormData(form.current!); f.set("match", JSON.stringify(p)); if (save) f.set("save", "1");
      const out = await send<Summary>(`/api/boxes/${box}/logs`, f);
      if (save) { window.location.assign(`/app/c/${box}`); return; }
      if (mine !== turn.current) return; // a newer choice is already on its way
      setLook(out); if (first) setTimeout(() => found.current?.focus(), 0);
    } catch (e) { if (mine === turn.current) setError((e as Error).message); }
    if (mine === turn.current) setBusy(false);
  }
  const change = (p: Pick) => { const m = { ...look!.match, probes }; void ask({ header: m.header, date: m.date, time: m.time, probes: m.probes, ...pick, ...p }); };
  const col = (l: Summary, i: number) => `${l.headers[i]}${l.sample[0]?.[i] ? `: ${l.sample[0][i].slice(0, 20)}` : ""}`, all = look?.headers.map((_, i) => i) ?? [];
  const probes = pick.probes ?? look?.match.probes ?? [];
  const submit = (e: FormEvent) => { e.preventDefault(); setLook(null); setPick({}); void ask({}); };
  return (
    <>
      <form ref={form} onSubmit={submit}>
        <p data-part="field"><label htmlFor="l-file">Probe file</label><input id="l-file" name="file" type="file" accept=".csv,.txt,.tsv,.xlsx" onChange={(e) => { setName(e.target.files?.[0]?.name ?? ""); setLook(null); }} /><small>Excel (.xlsx), CSV or text, up to 20 MB.</small></p>
        <details><summary>Or paste the rows</summary><p data-part="field"><label htmlFor="l-text">Rows, with the column titles on top</label><textarea id="l-text" name="text" rows={7} disabled={!!name} onChange={() => setLook(null)} /></p></details>
        {ice && <label className="check"><input type="checkbox" name="corrected" value="1" /><span>This file already has the ice bath readings taken off<br /><small>Some carrier programs do that. We would take them off twice.</small></span></label>}
        <p role="alert" data-part="error">{error}</p>
        {!look && <button type="submit" disabled={busy}>{busy ? "Reading" : "Read the file"}</button>}
      </form>
      {look && <section aria-labelledby="found" aria-busy={busy}>
        <h2 id="found" ref={found} tabIndex={-1}>{look.ask.length ? "One thing to settle first" : `${look.count.toLocaleString("en-US")} readings, ${look.first} to ${look.last}`}</h2>
        {look.ask.includes("columns") && <p role="alert">We can&apos;t tell which columns hold the time and the pulp probes. Pick them below.</p>}
        {look.ask.includes("unit") && <fieldset><legend>Are the readings in °C or °F?</legend><div className="row"><button type="button" disabled={busy} onClick={() => change({ unit: "C" })}>They are °C</button><button type="button" disabled={busy} onClick={() => change({ unit: "F" })}>They are °F</button></div></fieldset>}
        {look.ask.includes("order") && <fieldset><legend>The first date says {look.match.date !== null ? look.sample[0]?.[look.match.date] : "a day and a month"}. Which comes first?</legend><div className="row"><button type="button" disabled={busy} onClick={() => change({ order: "dmy" })}>The day</button><button type="button" disabled={busy} onClick={() => change({ order: "mdy" })}>The month</button></div></fieldset>}
        {!look.ask.length && <>
          <ul>{look.match.probes.map((p, i) => <li key={p}>Probe {i + 1} is the column &quot;{look.headers[p]}&quot;{look.ranges[i] ? `, from ${deg(look.ranges[i]!.low)} to ${deg(look.ranges[i]!.high)}` : ", with no reading"}</li>)}</ul>
          <p>Read as °{look.match.unit}{look.why.unit && `, because ${look.why.unit}`}.{look.why.order && ` Dates are ${look.match.order === "dmy" ? "day first" : "month first"}, because ${look.why.order}.`}{look.every && ` One reading every ${look.every} minutes.`}</p>
          {look.match.probes.length < 3 && <p role="alert">The rule asks for at least three pulp probes. We found {look.match.probes.length}. Tick the missing one below.</p>}
          {look.skipped.length > 0 && <details><summary>{look.skipped.length + look.moreSkipped} rows to know about</summary><ul>{look.skipped.map((s) => <li key={`${s.row}${s.why}`}>Row {s.row}: {s.why}</li>)}</ul></details>}
        </>}
        <details open={look.ask.includes("columns") || pick.probes !== undefined || pick.date !== undefined || pick.time !== undefined}><summary>Change the columns</summary><div className="grid2">
          <p data-part="field"><label htmlFor="l-date">Date</label><select id="l-date" value={(pick.date === undefined ? look.match.date : pick.date) ?? ""} onChange={(e) => change({ date: e.target.value === "" ? null : +e.target.value })}><option value="">Written above the rows</option>{all.map((i) => <option key={i} value={i}>{col(look, i)}</option>)}</select></p>
          <p data-part="field"><label htmlFor="l-time">Time</label><select id="l-time" value={(pick.time === undefined ? look.match.time : pick.time) ?? ""} onChange={(e) => change({ time: e.target.value === "" ? null : +e.target.value })}><option value="">In the date column</option>{all.map((i) => <option key={i} value={i}>{col(look, i)}</option>)}</select></p>
          <fieldset><legend>Pulp probes</legend>{all.filter((i) => i !== look.match.date && i !== look.match.time).map((i) => <label key={i} className="check"><input type="checkbox" checked={probes.includes(i)} onChange={(e) => change({ probes: (e.target.checked ? [...probes, i] : probes.filter((x) => x !== i)).sort((a, b) => a - b) })} />{col(look, i)}</label>)}</fieldset>
        </div></details>
        {!look.ask.length && look.count > 0 && <div className="row primary"><button type="button" disabled={busy} onClick={() => ask({ ...pick, ...look.match }, true)}>Count these readings</button></div>}
      </section>}
    </>
  );
}
