import type { Read } from "../engine/read.ts";
import { readText, readXlsx } from "../engine/table.ts";
import { when } from "../engine/words.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import { type BoxRow, type LogRow, pack } from "./book.ts";

const MAX_ROWS = 100_000;
/** The rows of an Excel or text file, or of pasted text. */
export async function rowsOf(file: File | null, pasted: string): Promise<string[][]> {
  if (!file && !pasted.trim()) throw new Oops(400, "Pick a file, or paste the rows.");
  let rows: string[][];
  if (file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      try { rows = readXlsx(bytes).sort((a, b) => b.rows.length - a.rows.length)[0]?.rows ?? []; } catch (e) { throw new Oops(400, (e as Error).message); }
    } else if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Oops(415, "This is an old Excel file (.xls). Save it as .xlsx or .csv and try again.");
    else if (bytes[0] === 0x25 && bytes[1] === 0x50) throw new Oops(415, "We can't read readings from a PDF. Ask the carrier for the log as Excel or CSV.");
    else {
      let text: string;
      if (bytes[0] === 0xff && bytes[1] === 0xfe) text = new TextDecoder("utf-16le").decode(bytes);
      else try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { text = new TextDecoder("windows-1252").decode(bytes); }
      if (text.includes("\u0000")) throw new Oops(415, "This looks like the carrier's own closed format. Open it in their program and export it as CSV or Excel.");
      rows = readText(text);
    }
  } else rows = readText(pasted);
  if (rows.length > MAX_ROWS) throw new Oops(413, "That file has more than 100,000 rows. Split it by date and load each part.");
  return rows;
}
/** What the browser shows before anything is saved. */
export const summary = (x: Read) => ({
  headers: x.headers, sample: x.sample, match: x.match, ask: x.ask, why: x.why, count: x.readings.length, every: x.everyMinutes, skipped: x.skipped.slice(0, 30), moreSkipped: Math.max(0, x.skipped.length - 30),
  first: x.readings.length ? when(x.readings[0].t, true) : null, last: x.readings.length ? when(x.readings.at(-1)!.t, true) : null,
  ranges: (x.readings[0]?.p ?? []).map((_, i) => { const v = x.readings.flatMap((r) => (r.p[i] === null ? [] : [r.p[i]!])); return v.length ? { low: Math.min(...v), high: Math.max(...v) } : null; }),
});
export type Summary = ReturnType<typeof summary>;
export const storeLog = (data: Scoped, box: BoxRow, x: Read, o: { name: string; fileId: string | null; by: string; corrected: boolean; clock: string; at?: string }) =>
  data.insert<LogRow>("log", { box_id: box.id, file_id: o.fileId, name: o.name, unit: x.match.unit, corrected: o.corrected, names: JSON.stringify(x.match.probes.map((i) => x.headers[i])), readings: pack(x.readings), skipped: JSON.stringify(x.skipped.slice(0, 500)), by_name: o.by, clock: o.clock, ...(o.at ? { created_at: o.at } : {}) });
