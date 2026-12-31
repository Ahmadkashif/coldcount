import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { count } from "@/engine/count";
import { answer, carrierMessage, deg, span, tone, when } from "@/engine/words";
import { demo } from "@/product/demo";
import { Dial } from "@/product/dial";
import { Site } from "@/product/shell";

export const metadata: Metadata = { title: "How it works", description: "One container from the packhouse to the port: loading, the probe file, a warm day, the message to the carrier, and the officer." };
const upTo = (d: number) => { const seen = demo.readings.filter((x) => x.t <= demo.loaded + d * 1440); return { seen, r: count(seen, demo.schedule, demo.arrival) }; };
export default function Page() {
  const three = upTo(3), eight = upTo(8), end = upTo(20), ice = [0.1, 0, 0.2], said = answer(eight.r, demo.schedule);
  const mail = carrierMessage({ number: "ZZZU 100200 4", vessel: "MV Sample", r: eight.r, s: demo.schedule, from: "Rosa, export desk", days: null });
  return (
    <Site wide>
      <section className="voyage-top"><div className="wrap"><h1>Twenty days at sea with one container</h1><p className="lead">Mandarins, loaded on September 1, docking on September 21. The readings are made up. Every count on this page is worked out by Coldcount.</p><div className="row"><Do path="/api/sample" then="/app">Try it with sample data</Do></div></div>
        <svg viewBox="0 0 1440 240" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
          <path d="M0 190h1440v50H0z" fill="#9fd0df" /><path d="M0 240V150c120-40 240-44 380-10 60 16 100 50 160 60v40z" fill="#1d7a4b" />
          {[60, 130, 200, 270, 340].map((x, i) => <g key={x}><path d={`M${x} ${168 - i % 2 * 8}v24`} stroke="#3b1d5e" strokeWidth="6" /><circle cx={x} cy={150 - i % 2 * 8} r="24" fill="#2c9460" stroke="#3b1d5e" strokeWidth="3" />{[[-9, -6], [8, 2], [-4, 11]].map(([a, b]) => <circle key={a} cx={x + a} cy={150 - i % 2 * 8 + b} r="4.6" fill="#f47b20" />)}</g>)}
          <path d="M760 172h500l34-34h60l-28 66H800z" fill="#3b1d5e" /><path d="M1262 138V70h50v68z" fill="#fff" stroke="#3b1d5e" strokeWidth="4" /><path d="M1270 84h34M1270 98h34" stroke="#3b1d5e" strokeWidth="5" />
          {Array.from({ length: 18 }, (_, i) => <rect key={i} x={800 + (i % 9) * 50} y={i < 9 ? 138 : 104} width="47" height="32" fill={["#f47b20", "#fff", "#8a6fae", "#ffb066"][(i * 5 + (i > 8 ? 1 : 0)) % 4]} stroke="#3b1d5e" strokeWidth="3" />)}
          <path d="M0 204q30-12 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0v36H0z" fill="#9fd0df" />
        </svg></section>
      <section className="route"><ol>
        <li><span className="day" aria-hidden="true">1</span><div className="tell"><h2>Day 1: add the container</h2><p>Type the number, the fruit, and the schedule on the import permit. If you checked the probes in ice water before loading, add what each one read. Coldcount takes it off.</p></div>
          <div className="proof"><table><caption className="vh">Ice water check</caption><thead><tr><th scope="col">Probe</th><th scope="col">In ice water</th><th scope="col">Reads 1.2 °C later</th></tr></thead><tbody>{ice.map((v, i) => <tr key={i}><td>{i + 1}</td><td>{deg(v)}</td><td>counted as {deg(1.2 - v)}</td></tr>)}</tbody></table></div></li>
        <li><span className="day" aria-hidden="true">3</span><div className="tell"><h2>Day 3: load the first file</h2><p>Excel, CSV or pasted rows. You see what was understood before anything is saved. If the file doesn&apos;t say °C or °F, or the date could be read two ways, you are asked.</p></div>
          <div className="proof"><p className="said">{three.seen.length} readings, {when(three.r.first!)} to {when(three.r.last!)}</p><table><caption className="vh">The three lines on day 3</caption><thead><tr><th scope="col">All probes at or below</th><th scope="col">Count started</th><th scope="col">Would end</th></tr></thead><tbody>{three.r.lines.map((l) => <tr key={l.line.f}><td>{l.line.f} °F for {l.line.days} days</td><td>{when(l.accepted.start!)}</td><td>{when(l.accepted.finish!)}</td></tr>)}</tbody></table></div></li>
        <li><span className="day" aria-hidden="true">8</span><div className="tell"><h2>Day 8: a probe went warm</h2><p>The next file joins the first. Hours in both files count once. Two of the three counts began again, and the third did not.</p></div>
          <div className="proof two"><Dial readings={eight.seen} result={eight.r} schedule={demo.schedule} arrival={demo.arrival} label="Round chart on day 8" /><div className="stack"><p className={`said tone ${tone[eight.r.state]}`}>{said.headline}</p><p>{said.because}</p></div></div></li>
        <li><span className="day" aria-hidden="true">8</span><div className="tell"><h2>The same day: write to the carrier</h2><p>The message names the hours. You can change it, copy it, and send it from your own mail. Coldcount never contacts a carrier and never changes a set point.</p></div>
          <div className="proof"><p><b>{mail.subject}</b></p><pre>{mail.text}</pre></div></li>
        <li><span className="day" aria-hidden="true">20</span><div className="tell"><h2>Day 20: a report for the port</h2><p>The importer or broker gets a link or a PDF: the count, the chart, every hour in question, and the rule behind it. When the officer decides, you record it.</p></div>
          <div className="proof"><p className="said tone good">{answer(end.r, demo.schedule).headline}</p><p>{span(demo.arrival - end.r.finish!)} before the ship docks. Coldcount says &quot;count complete&quot;. Only an authorized officer can say the treatment is.</p></div></li>
      </ol></section>
      <section className="quay"><div className="wrap"><h2>Have a file from a finished trip? Try that one first.</h2><div className="row"><Link className="button" href="/sign-up">Count a container free</Link><Link href="/method" style={{ color: "#fff" }}>Read the rules we count by</Link></div></div></section>
    </Site>
  );
}
