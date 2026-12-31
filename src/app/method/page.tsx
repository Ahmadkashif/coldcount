import type { Metadata } from "next";
import Link from "next/link";
import { checked, limits, schedules, sources } from "@/engine/rules";
import { deg } from "@/engine/words";
import { compared } from "@/product/compared";
import { Site } from "@/product/shell";

export const metadata: Metadata = { title: "The rules we count by", description: "Every cold treatment schedule line Coldcount knows, each rule with its source, and how the count did against 40 hand-worked voyages." };
const caps = new Map(schedules.flatMap((s) => s.lines.map((l) => [l.f, l.c] as const))), temps = [...caps.keys()].sort((a, b) => a - b);
const Dots = ({ hit }: { hit: number }) => <svg viewBox="0 0 800 20" aria-hidden="true">{Array.from({ length: compared.of }, (_, i) => <circle key={i} cx={10 + i * 20} cy="10" r="7.5" className={i < hit ? "hit" : "miss"} />)}</svg>;
export default function Page() {
  return (
    <Site>
      <h1>How cold, for how many days</h1>
      <p className="lead">The number in each circle is the days needed when every probe stays at or below that temperature. Your import permit names the schedule. We checked these on {checked}.</p>
      <div className="scroll" tabIndex={0} role="region" aria-label="Schedules"><table className="ladder cold"><thead><tr><th scope="col">Schedule</th>{temps.map((f) => <th key={f} scope="col">{f} °F<br /><small>{deg(caps.get(f)!)}</small></th>)}</tr></thead>
        <tbody>{schedules.map((s) => <tr key={s.id}><th scope="row"><b>{s.id}</b>{s.pests}{s.origin && `. Fruit from ${s.origin} only`}{s.source.length === 1 && " *"}</th>{temps.map((f) => { const l = s.lines.find((x) => x.f === f); return <td key={f}>{l && <b className={l.days > 16 ? "long" : ""}>{l.days}</b>}</td>; })}</tr>)}</tbody></table></div>
      <p>Lines are from {["cfr2009", "manual2018"].map((k, i) => <span key={k}>{i > 0 && " and "}<a href={sources[k].url}>{sources[k].name}</a></span>)}. Lines marked * are only in the second one, which is a copy and not the government&apos;s own page. The USDA site did not let our reader open the current manual. So compare the line with your permit before you rely on it.</p>
      <h2>The rules for the hours</h2>
      <ul className="rulelist wide">{Object.values(limits).map((l) => <li key={l.where}><span>{l.says}</span><a href={sources[l.source].url}>{sources[l.source].name}, {l.where}</a></li>)}<li><span>T107-e has its own rule. {schedules.find((s) => s.id === "T107-e")!.note}</span><a href={sources.cfr2009.url}>{sources.cfr2009.name}</a></li></ul>
      <div className="halves"><section><h2>Two dates when a person must judge</h2>
      <p>A gap over an hour, a jump over 0.39 °C or a probe that gives no reading can void a treatment, unless an officer can verify it. No program can know that. So Coldcount counts twice, once as if the officer accepts it and once as if not, and shows both ends.</p></section>
      <section><h2>What we don&apos;t cover</h2>
      <ul><li>Fruit going anywhere but the United States. Other countries have other rules.</li><li>Lychee, longan and sand pear schedules. The two printed versions we read don&apos;t agree.</li><li>Fumigation, irradiation, warehouse cold rooms and ship holds.</li></ul></section></div>
      <h2>Did it count right?</h2>
      <div className="halves tested"><div className="stack"><p>We worked out {compared.of} made-up voyages by hand and compared three ways to get the finish time. Filled means right to the hour.</p>
      <p>We wrote both the voyages and the program, so this shows that the program follows the rule as we read it. It is not proof on real cargo. No carrier&apos;s real file has been tried yet. If you have one from a finished trip, <Link href="/contact">we would like to hear from you</Link>.</p></div>
      <div className="dots"><div><b>Coldcount: {compared.ours} of {compared.of}</b><Dots hit={compared.ours} /></div><div><b>Adding up the cold hours: {compared.addHours} of {compared.of}</b><Dots hit={compared.addHours} /></div><div><b>Counting again from the last red number: {compared.lastRed} of {compared.of}</b><Dots hit={compared.lastRed} /></div></div></div>
    </Site>
  );
}
