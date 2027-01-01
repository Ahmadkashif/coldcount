import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do, ShareLink } from "@/client/account-forms";
import { DecisionForm } from "@/client/box-form";
import { Message } from "@/client/message";
import { carrierMessage, when } from "@/engine/words";
import { type BoxRow, openBox, type PaperRow } from "@/product/book";
import { canDelete } from "@/product/finished";
import { decisionText } from "@/product/papers";
import { CountView, spaced } from "@/product/view";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
import { zoneOf } from "@/server/zone";

export const metadata: Metadata = { title: "Container" };
export default async function Page({ params }: PageProps<"/app/c/[id]">) {
  const ws = await pageWorkspace(), b = ws.data.find<BoxRow>("box", (await params).id);
  if (!b) notFound();
  const o = openBox(ws.data, b), papers = ws.data.list<PaperRow>("paper", { where: { box_id: b.id }, desc: true }), loaded = o.readings.length > 0, made = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: zoneOf(ws).zone });
  const mail = carrierMessage({ number: b.number, vessel: b.vessel, r: o.result, s: o.schedule, from: ws.user.name, days: null });
  return (
    <>
      <div className="head"><div><h1>{spaced(b.number)}</h1><p>{b.fruit} from {b.origin}{b.vessel && `, on ${b.vessel}`}{b.port && ` to ${b.port}`}{o.arrival !== null && `, docks ${when(o.arrival)}`}</p></div>
        <div className="row"><Link className="button primary" href={`/app/c/${b.id}/load`}>Load a probe file</Link><Link className="button" href={`/app/c/${b.id}/edit`}>Change details</Link></div></div>
      {o.warning && <p className="note warn">{o.warning}</p>}
      {b.decision !== "none" && <p className="note"><b>Officer&apos;s decision, as you recorded it</b>{decisionText(b)}</p>}
      <CountView o={o} />
      {loaded && <section aria-labelledby="report"><h2 id="report">Report</h2>
        <div className="row"><span className="primary"><Do path={`/api/boxes/${b.id}/papers`} body={{}} then={`/app/c/${b.id}?made=${papers.length + 1}#report`}>Make a report (PDF)</Do></span><a className="button" href={`/api/boxes/${b.id}/hours`} download>Hour list (CSV)</a></div>
        {papers.length > 0 && <ul className="plainlist">{papers.map((p) => <li key={p.id}><span><a href={`/api/files/${p.file_id}`}>{made.format(new Date(p.created_at))}</a><br />{p.headline}</span>{canDelete(ws, b) && <span className="link"><Do path={`/api/papers/${p.id}`} method="DELETE" confirm={`Delete the report of ${made.format(new Date(p.created_at))} for ${b.number}?`}>Delete</Do></span>}</li>)}</ul>}
      </section>}
      {loaded && <section aria-labelledby="ask"><h2 id="ask">Message to the carrier</h2><Message subject={mail.subject} text={mail.text} /></section>}
      {loaded && <section aria-labelledby="link"><h2 id="link">Link for the importer or broker</h2><p>They see the count, the chart and the hours. They can&apos;t change anything, and they don&apos;t see your notes.</p>
        {ws.sample ? <p>Sample containers can&apos;t be shared. <Link href="/sign-up">Create an account</Link> to send a link.</p> : <ShareLink kind="box" id={b.id} link={getShare(ws, "box", b.id)} />}</section>}
      {loaded && <section aria-labelledby="officer"><h2 id="officer">Officer&apos;s decision</h2><DecisionForm id={b.id} now={b} /></section>}
      <section aria-labelledby="files"><h2 id="files">Probe files</h2>
        {o.logs.length === 0 && <p>None yet. <Link href={`/app/c/${b.id}/load`}>Load the first one</Link></p>}
        <ul className="plainlist">{o.logs.map((l) => <li key={l.id}><span>{l.file_id ? <a href={`/api/files/${l.file_id}`}>{l.name}</a> : l.name}<br /><small>Loaded by {l.by_name}, read as °{l.unit}{l.corrected ? ", ice bath already taken off" : ""}</small></span>
          {o.ice.some((v) => v !== null) && <span className="link"><Do path={`/api/logs/${l.id}`} method="PATCH" body={{ corrected: !l.corrected }}>{l.corrected ? "Take the ice bath off here" : "Ice bath was already taken off"}</Do></span>}
          {canDelete(ws, b) && <span className="link"><Do path={`/api/logs/${l.id}`} method="DELETE" confirm={`Remove ${l.name} and its readings from ${b.number}?`}>Remove</Do></span>}</li>)}</ul>
        {b.note && <><h3>Note</h3><p style={{ whiteSpace: "pre-wrap" }}>{b.note}</p></>}
      </section>
    </>
  );
}
