import { type ReportOf, reportPdf } from "../engine/report.ts";
import { verdict } from "../engine/words.ts";
import { saveFile } from "../server/files.ts";
import type { Scoped } from "../server/scoped.ts";
import type { OpenBox, PaperRow } from "./book.ts";

export const decisionText = (b: OpenBox["box"]) => (b.decision === "none" ? "" : `${b.decision === "accepted" ? "Accepted" : "Not accepted"}${b.decision_by ? ` by ${b.decision_by}` : ""}${b.decision_on ? ` on ${b.decision_on}` : ""}.${b.decision_note ? ` ${b.decision_note}` : ""}`);
export const reportOf = (o: OpenBox, madeBy: string, madeOn: string, sample: boolean): ReportOf => ({
  ...o.box, arrival: o.arrival, schedule: o.schedule, result: o.result, readings: o.readings, clashes: o.clashes, ice: o.ice, corrected: o.corrected, files: o.logs.map((l) => l.name),
  skipped: o.logs.reduce((n, l) => n + JSON.parse(l.skipped).length, 0), warning: o.warning, decision: decisionText(o.box), madeBy, madeOn, sample,
});
/** Makes the PDF, keeps it with the workspace's files, and lists it. A report stays as it was on the day it was made. */
export async function makePaper(ws: { id: string; userId: string | null; data: Scoped; sample: boolean }, o: OpenBox, by: string, at = new Date()): Promise<PaperRow> {
  const bytes = await reportPdf(reportOf(o, by, at.toISOString().slice(0, 10), ws.sample));
  const file = await saveFile(ws.id, ws.userId, { name: `${o.box.number}-count-${at.toISOString().slice(0, 10)}.pdf`, bytes });
  return ws.data.insert<PaperRow>("paper", { box_id: o.box.id, file_id: file.id, number: o.box.number, headline: verdict(o.result, o.schedule), by_name: by, created_at: at.toISOString() });
}
