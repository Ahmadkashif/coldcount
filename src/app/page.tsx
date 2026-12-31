import Image from "next/image";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Hero } from "@/client/hero";
import { count } from "@/engine/count";
import { readLog } from "@/engine/read";
import { readText } from "@/engine/table";
import { carrierMessage, dayOf, deg, when } from "@/engine/words";
import { demo, quiet, scraps } from "@/product/demo";
import { Lanes } from "@/product/lanes";
import { SiteFoot, SiteHead } from "@/product/shell";

export default function Home() {
  const day8 = demo.readings.filter((x) => x.t <= demo.loaded + 8 * 1440), r = count(day8, demo.schedule, demo.arrival), q = count(quiet.readings, quiet.schedule, quiet.arrival);
  const read = scraps.map((s) => ({ ...s, got: readLog(readText(s.text)) }));
  const mail = carrierMessage({ number: "ZZZU 100200 4", vessel: "MV Sample", r, s: demo.schedule, from: "Rosa, export desk", days: null });
  const marks: [number, string, string][] = [[q.finish!, "yes", "Ends if the officer accepts the gap"], [quiet.arrival, "ship", "Ship docks"], [q.finishStrict!, "no", "Ends if not"]];
  const dates = new Map(marks.map(([t, c, s]) => [Math.floor(t / 1440), { c, s }])), first = Math.floor(quiet.loaded / 1440), gap = Math.floor(q.best!.questions[0].from / 1440);
  const lead = new Date(first * 86400_000).getUTCDay();
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <SiteHead over />
      <main id="main" tabIndex={-1}>
        <Hero>
          <h1>Will the cold days be done before the ship docks?</h1>
          <p className="lead">Load the probe file from your reefer. Coldcount counts the cold treatment on every line of the USDA schedule and shows the hour it ends, while there is still time to act.</p>
          <div className="row"><Link className="button primary" href="/sign-up">Count a container free</Link><Do path="/api/sample" then="/app">Try it with sample data</Do></div>
        </Hero>

        <section className="race"><div className="wrap">
          <h2>A warm afternoon breaks one count. It may not break them all.</h2>
          <p className="lead">USDA schedules give more than one way to finish: colder for fewer days, or a little warmer for more. This is the container above on day 8. Someone looking for red numbers would start again at zero. The 36 °F count never stopped.</p>
          <Lanes r={r} arrival={demo.arrival} />
        </div></section>

        <section className="files"><div className="wrap">
          <div className="scraps">{read.map((s) => <figure key={s.from} className="scrap"><figcaption>{s.from}</figcaption><pre>{s.text}</pre></figure>)}</div>
          <div className="tidy">
            <h2>Every carrier writes the file its own way</h2>
            <p>Coldcount finds the time and the pulp probes, and leaves out set point and return air. If it can&apos;t tell day from month, or °C from °F, it asks you. It never guesses.</p>
            <table><caption>The last row of each file, read by Coldcount</caption><thead><tr><th scope="col">Time</th><th scope="col">Probe 1</th><th scope="col">Probe 2</th><th scope="col">Probe 3</th></tr></thead>
              <tbody>{read.map((s) => { const x = s.got.readings.at(-1); return x && <tr key={s.from}><td>{when(x.t)}</td>{x.p.map((v, i) => <td key={i}>{v === null ? "none" : deg(v)}</td>)}</tr>; })}</tbody></table>
          </div>
        </div></section>

        <section className="dates"><div className="wrap">
          <figure className="month">
            <figcaption>September, for a container whose logger went silent for four hours</figcaption>
            <ol aria-hidden="true">{["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <li key={`h${i}`} className="dow">{d}</li>)}{Array.from({ length: lead }, (_, i) => <li key={`e${i}`} className="none" />)}
              {Array.from({ length: 30 }, (_, i) => { const d = first + i, m = dates.get(d); return <li key={i} className={m?.c ?? (d === gap ? "gap" : "")}><span>{i + 1}</span>{(m || d === gap) && <em>{m?.s ?? "Four hours missing"}</em>}</li>; })}</ol>
          </figure>
          <div className="stack">
            <h2>When an officer may ask, you see both dates</h2>
            <p>A gap over an hour or a jump over 0.39 °C can void a treatment, unless an officer can verify the fruit stayed cold. That is the officer&apos;s call, so Coldcount shows both ends.</p>
            <dl>{marks.map(([t, c, s]) => <div key={c}><dt className={c}>{s}</dt><dd>{when(t)}</dd></div>)}</dl>
            <p><Link href="/method">Read the rules, with links to the source</Link></p>
          </div>
        </div></section>

        <section className="send"><div className="wrap">
          <div className="stack"><h2>Then ask the carrier about the exact hours</h2><p>The message is written for you from the readings. You check it and send it from your own mail. The report goes to the importer, the broker or the officer.</p></div>
          <div className="mail"><p><b>{mail.subject}</b></p><pre>{mail.text}</pre></div>
          <Image className="sheet" src="/screens/report.png" alt="The report: the result, a chart of three probes, and each line of the schedule" width={900} height={1165} sizes="(max-width: 860px) 90vw, 420px" />
        </div></section>

        <section className="crate"><div className="wrap"><div className="label">
          <svg viewBox="0 0 520 330" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">{[[430, 260, 92], [250, 290, 78], [345, 130, 84], [500, 90, 70]].map(([x, y, r], i) => <g key={i}><circle cx={x} cy={y} r={r} fill={["#ffa04d", "#ff9238", "#ffb066", "#ff9a42"][i]} stroke="#2a1145" strokeWidth="6" /><path d={`M${x} ${y - r + 16}c-4-26 8-44 40-46 2 26-12 44-40 46z`} fill="#1d7a4b" stroke="#2a1145" strokeWidth="5" /></g>)}</svg>
          <h2>Three containers free, then $149 a month for ten</h2>
          <p>No card for the trial. No price per user. An officer decides if a treatment is complete. Coldcount only counts, and says so on every report.</p>
          <div className="row"><Link className="button" href="/sign-up">Count a container free</Link><Link href="/pricing">See the prices</Link></div>
        </div></div></section>
      </main>
      <SiteFoot />
    </>
  );
}
