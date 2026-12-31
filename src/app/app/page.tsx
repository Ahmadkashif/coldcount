import type { Metadata } from "next";
import Link from "next/link";
import { answer, stateName, tone, when } from "@/engine/words";
import { openAll, type OpenBox } from "@/product/book";
import { Ring, Sail, spaced } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Containers" };
const rank = (o: OpenBox) => (o.box.decision !== "none" ? 1e12 : o.result.state === "complete" ? 1e10 : o.result.spare === null ? 1e9 : Math.min(o.result.spare, o.result.spareStrict ?? Infinity));

export default async function Page() {
  const ws = await pageWorkspace(), all = openAll(ws.data).sort((a, b) => rank(a) - rank(b));
  const act = all.filter((o) => o.box.decision === "none" && ["late", "ask", "completeAsk", "waiting"].includes(o.result.state)).length;
  if (!all.length) return (
    <><h1>Add your first container</h1><p className="lead">You need its number, the schedule on the import permit, and the probe file from the carrier or the logger.</p>
      <div className="row"><Link className="button primary" href="/app/new">Add a container</Link><a href="/sample-log" download>Download a made-up probe file to try</a></div></>
  );
  return (
    <>
      <div className="head"><div><h1>{act ? `${act} of ${all.length} containers need${act === 1 ? "s" : ""} you` : "Every container is on course"}</h1><p>The one with the least time to spare is on top.</p></div><Link className="button primary" href="/app/new">Add a container</Link></div>
      <ul className="board">{all.map((o) => { const { box: b, result: r } = o; return (
        <li key={b.id} className={b.decision === "accepted" ? "good" : b.decision === "rejected" ? "bad" : tone[r.state]}><Link href={`/app/c/${b.id}`}>
          <Ring r={r} />
          <div><h2>{spaced(b.number)}</h2><p>{b.fruit} from {b.origin}</p><small>{b.vessel}</small></div>
          <div className="track"><Sail r={r} arrival={o.arrival} /><small>{r.best ? `${Math.floor(r.best.accepted.minutes / 1440)} of ${r.best.line.days} days counted` : r.first === null ? "Load a probe file" : "Count not started"}{o.arrival !== null && `, docks ${when(o.arrival)}`}</small></div>
          <p className="said"><b>{b.decision === "none" ? answer(r, o.schedule).headline : b.decision === "accepted" ? "Accepted by an officer" : "Not accepted by an officer"}</b><small>{stateName[r.state]}</small></p>
        </Link></li>); })}</ul>
      <p className="quiet">The number in the ring is full days counted. The upright mark is the day the ship docks.</p>
    </>
  );
}
