import type { Metadata } from "next";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
import { zoneOf } from "@/server/zone";

export const metadata: Metadata = { title: "History" };

const said: Record<string, string> = { "workspace.zone": "changed the time zone", "box.added": "added a container", "box.changed": "corrected a container", "box.decided": "recorded an officer's decision", "box.reopened": "took back an officer's decision", "box.deleted": "deleted a container", "log.loaded": "loaded a probe file", "log.changed": "changed how a probe file is corrected", "log.deleted": "removed a probe file", "paper.made": "made a report", "paper.deleted": "deleted a report", "link.made": "made a link", "link.renewed": "replaced a link", "link.stopped": "switched off a link", "file.deleted": "deleted a file" };
const names: Record<string, string> = { number: "number", fruit: "fruit", origin: "country", vessel: "ship", port: "port", arrive: "arrival", schedule: "schedule", ice: "ice bath readings", note: "note", decision: "decision", decision_by: "officer", decision_on: "day", decision_note: "what they said" };
/** What a correction changed, in a few words. The full record is in the export. */
function changed(before: string | null, after: string | null) {
  if (!before || !after) return "";
  try {
    const a = JSON.parse(before), b = JSON.parse(after), short = (v: unknown) => (v === null || v === "" ? "empty" : String(v).slice(0, 40));
    const list = Object.keys(b).filter((k) => names[k] && k in a).map((k) => `${names[k]} from ${short(a[k])} to ${short(b[k])}`);
    return list.length ? `: ${list.join(", ")}` : "";
  } catch { return ""; }
}

export default async function Page() {
  const ws = await pageWorkspace(), when = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: zoneOf(ws).zone });
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes in this workspace. The full record is in the export.</p>
      <ul className="plainlist num">{history(ws.id, { count: 200 }).map((h) => (
        <li key={h.id}><span><time dateTime={h.at}>{when.format(new Date(h.at))}</time> {h.user_name}: {said[h.action] ?? h.action.replace(".", " ")}{h.subject && h.subject !== "box" && `, ${h.subject}`}{changed(h.before, h.after)}</span></li>
      ))}</ul>
    </>
  );
}
