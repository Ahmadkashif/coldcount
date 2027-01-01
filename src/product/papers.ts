import { clockOf, readLog } from "../engine/read.ts";
import { type ReportOf, reportPdf } from "../engine/report.ts";
import { verdict } from "../engine/words.ts";
import { readFile, saveFile } from "../server/files.ts";
import type { Scoped } from "../server/scoped.ts";
import { dayOf } from "../server/zone.ts";
import type { LogRow, OpenBox, PaperRow } from "./book.ts";
import { rowsOf } from "./logs.ts";

export const decisionText = (b: OpenBox["box"]) => (b.decision === "none" ? "" : `${b.decision === "accepted" ? "Accepted" : "Not accepted"}${b.decision_by ? ` by ${b.decision_by}` : ""}${b.decision_on ? ` on ${b.decision_on}` : ""}.${b.decision_note ? ` ${b.decision_note}` : ""}`);
export const reportOf = (o: OpenBox, madeBy: string, madeOn: string, sample: boolean, clocks: (string | null)[]): ReportOf => ({
  ...o.box, arrival: o.arrival, schedule: o.schedule, result: o.result, readings: o.readings, clashes: o.clashes, ice: o.ice, corrected: o.corrected, files: o.logs.map((l) => l.name), clocks,
  skipped: o.logs.reduce((n, l) => n + JSON.parse(l.skipped).length, 0), warning: o.warning, decision: decisionText(o.box), madeBy, madeOn, sample,
});
/** What each file says about its clock. Files loaded before we kept that are read again. */
async function clocksOf(ws: { id: string; data: Scoped }, logs: LogRow[]) {
  const all: (string | null)[] = [];
  for (const l of logs) {
    if (l.clock === null && l.file_id && ws.data.find("file", l.file_id)) {
      const { data, name } = readFile(ws.id, l.file_id), rows = await rowsOf(new File([new Uint8Array(data)], name), "");
      l.clock = clockOf(rows, readLog(rows).match); ws.data.update("log", l.id, { clock: l.clock });
    }
    all.push(l.clock);
  }
  return all;
}
/** Makes the PDF, keeps it with the workspace's files, and lists it. A report stays as it was on the day it was made. */
export async function makePaper(ws: { id: string; userId: string | null; data: Scoped; sample: boolean }, o: OpenBox, by: string, at = new Date()): Promise<PaperRow> {
  const day = dayOf(ws, at), bytes = await reportPdf(reportOf(o, by, day, ws.sample, await clocksOf(ws, o.logs)));
  const file = await saveFile(ws.id, ws.userId, { name: `${o.box.number}-count-${day}.pdf`, bytes });
  return ws.data.insert<PaperRow>("paper", { box_id: o.box.id, file_id: file.id, number: o.box.number, headline: verdict(o.result, o.schedule), by_name: by, made_on: day, created_at: at.toISOString() });
}
