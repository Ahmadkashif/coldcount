import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib";
import type { Mark, Reading, Result } from "./count.ts";
import type { Clash } from "./read.ts";
import { checked, limits, type Schedule, sources } from "./rules.ts";
import { thin } from "./thin.ts";
import { answer, breakAt, clockSays, dayOf, deg, lineName, markWords, next, span, tone, verdict, when } from "./words.ts";

export type ReportOf = {
  number: string; fruit: string; origin: string; vessel: string; port: string; arrival: number | null; schedule: Schedule; result: Result; readings: Reading[]; clashes: Clash[];
  ice: (number | null)[]; corrected: boolean; files: string[]; clocks: (string | null)[]; skipped: number; warning: string | null; decision: string; note: string; madeBy: string; madeOn: string; sample: boolean;
};
const swaps: Record<string, string> = { "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-", "\u2026": "...", "\u00a0": " " };
/** The PDF's built-in fonts hold western letters only. Accents outside them are dropped and anything else becomes a question mark. */
const safe = (s: string) => [...s.normalize("NFC")].map((c) => swaps[c] ?? (c.charCodeAt(0) < 32 ? " " : c.codePointAt(0)! < 256 ? c : c.normalize("NFD")[0].codePointAt(0)! < 256 ? c.normalize("NFD")[0] : "?")).join("");

/** The report a person sends to the importer, the broker or the officer. */
export async function reportPdf(x: ReportOf): Promise<Uint8Array<ArrayBuffer>> {
  const doc = await PDFDocument.create();
  doc.setTitle(safe(`Cold treatment count, ${x.number}`)); doc.setProducer("Coldcount"); doc.setCreator("Coldcount"); doc.setLanguage("en-US");
  const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 612, H = 792, M = 54, ink = rgb(0.13, 0.12, 0.32), red = rgb(0.72, 0.08, 0.2), faint = rgb(0.78, 0.82, 0.88), probe = [rgb(0.13, 0.36, 0.72), rgb(0.16, 0.5, 0.36), rgb(0.76, 0.33, 0.05), rgb(0.45, 0.2, 0.6)];
  let page!: PDFPage, y = 0;
  const add = () => { page = doc.addPage([W, H]); y = H - M; };
  const room = (h: number) => { if (y - h < M + 14) add(); };
  const wrap = (s: string, f: PDFFont, size: number, width: number) => {
    const out: string[] = [];
    let line = "";
    for (let word of safe(s).split(/\s+/)) {
      while (f.widthOfTextAtSize(word, size) > width) { let n = word.length; while (n > 1 && f.widthOfTextAtSize(word.slice(0, n), size) > width) n--; if (line) { out.push(line); line = ""; } out.push(word.slice(0, n)); word = word.slice(n); }
      const joined = line ? `${line} ${word}` : word;
      if (f.widthOfTextAtSize(joined, size) > width) { out.push(line); line = word; } else line = joined;
    }
    return [...out, line];
  };
  const text = (s: string, { size = 10.5, f = font, color = ink, gap = 5, x: at = M, width = W - 2 * M } = {}) => {
    for (const l of wrap(s, f, size, width)) { room(size * 1.4); y -= size * 1.4; page.drawText(l, { x: at, y: y + size * 0.3, size, font: f, color }); }
    y -= gap;
  };
  const heading = (s: string) => { room(48); y -= 8; text(s, { size: 13, f: bold, gap: 4 }); };
  const table = (heads: string[], widths: number[], rows: string[][]) => {
    const size = 8.5, line = (cells: string[], f: PDFFont) => {
      const parts = cells.map((c, i) => wrap(c, f, size, widths[i] - 8)), h = Math.max(...parts.map((p) => p.length)) * size * 1.35 + 6;
      const before = page; room(h); if (page !== before && f !== bold) line(heads, bold);
      let at = M;
      parts.forEach((p, i) => { p.forEach((t, k) => page.drawText(t, { x: at, y: y - 10 - k * size * 1.35, size, font: f, color: ink })); at += widths[i]; });
      y -= h; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: faint });
    };
    room(40); line(heads, bold); rows.forEach((r) => line(r, font)); y -= 8;
  };
  const r = x.result, said = answer(r, x.schedule), best = r.best;
  add();
  if (x.sample) text("SAMPLE. Made-up container and readings.", { f: bold, color: red });
  text(`Cold treatment count for ${x.number}`, { size: 18, f: bold, gap: 2 });
  text([`${x.fruit} from ${x.origin}`, x.vessel && `on ${x.vessel}`, x.port && `to ${x.port}`].filter(Boolean).join(" "), { gap: 2 });
  text(`Made ${x.madeOn} by ${x.madeBy}. ${clockSays(x.clocks)}`, { size: 9, gap: 10 });
  text(verdict(r, x.schedule), { size: 14, f: bold, color: tone[r.state] === "bad" ? red : ink, gap: 3 });
  text(said.because);
  text("This is a count of the readings against the published rule. It is not a treatment certificate. Only an authorized officer can declare a treatment complete.", { size: 9, gap: 8 });
  if (x.warning) text(`Check: ${x.warning}`, { color: red });

  if (x.readings.length) {
    const L = M + 34, R = W - M, top = y - 6, h = 170, pts = thin(x.readings, 300);
    const cap = Math.max(...x.schedule.lines.map((l) => l.c)), vals = pts.flatMap((q) => q.p.filter((v) => v !== null)) as number[];
    const lo = Math.floor(Math.min(cap - 1.5, ...vals.map((v) => Math.max(v, cap - 6)))), hi = Math.ceil(Math.min(Math.max(cap + 1, ...vals), cap + 5));
    const from = r.first!, to = Math.max(r.last!, x.arrival ?? 0, r.finish ?? 0), px = (t: number) => L + ((t - from) / Math.max(1, to - from)) * (R - L), py = (v: number) => top - h + ((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo)) * h;
    for (let v = lo; v <= hi; v++) { page.drawLine({ start: { x: L, y: py(v) }, end: { x: R, y: py(v) }, thickness: 0.4, color: faint }); page.drawText(`${v} °C`, { x: M, y: py(v) - 3, size: 8, font, color: ink }); }
    const line = best?.line ?? x.schedule.lines.at(-1)!;
    const ext = x.schedule.extend, caps = ext ? [{ c: line.c, say: `Starts at ${lineName(line)}` }, { c: ext.voidC, say: `Counts again over ${lineName(breakAt(x.schedule, line))}` }] : [{ c: line.c, say: `Limit ${lineName(line)}` }];
    for (const { c, say } of caps) {
      page.drawLine({ start: { x: L, y: py(c) }, end: { x: R, y: py(c) }, thickness: 1.2, color: red });
      page.drawText(safe(say), { x: (L + R) / 2 - 40, y: py(c) + 3, size: 8, font: bold, color: red });
    }
    x.readings[0].p.forEach((_, k) => {
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (a.p[k] === null || b.p[k] === null || b.hole) continue; page.drawLine({ start: { x: px(a.t), y: py(a.p[k]!) }, end: { x: px(b.t), y: py(b.p[k]!) }, thickness: 0.9, color: probe[k % 4] }); }
      page.drawText(`Probe ${k + 1}`, { x: L + k * 56, y: top - h - 26, size: 8.5, font: bold, color: probe[k % 4] });
    });
    const mark = (t: number, s: string, up: number) => { page.drawLine({ start: { x: px(t), y: top }, end: { x: px(t), y: top - h }, thickness: 1, color: ink, dashArray: [3, 2] }); const w = bold.widthOfTextAtSize(s, 8); const at = px(t) - w - 3 < L + 40 ? px(t) + 3 : px(t) - w - 3; page.drawRectangle({ x: at - 1, y: top - 11 - up, width: w + 2, height: 10, color: rgb(1, 1, 1) }); page.drawText(s, { x: at, y: top - 9 - up, size: 8, font: bold, color: ink }); };
    if (best?.accepted.start != null) mark(best.accepted.start, `Starts ${dayOf(best.accepted.start)}`, 0);
    if (r.finish !== null) mark(r.finish, `Count ends ${dayOf(r.finish)}`, 11);
    if (x.arrival !== null) mark(x.arrival, `Arrives ${dayOf(x.arrival)}`, 22);
    page.drawText(when(from), { x: L, y: top - h - 12, size: 8, font, color: ink });
    const end = when(to); page.drawText(end, { x: R - font.widthOfTextAtSize(end, 8), y: top - h - 12, size: 8, font, color: ink });
    y = top - h - 40;
  }
  heading("Every line of the schedule");
  text(`${x.schedule.id}, against ${x.schedule.pests}.${x.schedule.note ? ` ${x.schedule.note}` : ""}`);
  table(["All probes at or below", "Days", "Count started", "Counted so far", "Ends", "If questions are refused"], [104, 36, 88, 88, 88, 100], r.lines.map((l) => [lineName(l.line), String(l.line.days), l.accepted.start === null ? "not started" : when(l.accepted.start), l.accepted.start === null ? "" : span(l.accepted.minutes), l.accepted.finish === null ? "" : `${when(l.accepted.finish)}${l.accepted.state === "complete" ? ", full" : ""}`, l.strict.finish === null ? "" : when(l.strict.finish)]));
  const rows = (m: Mark[], n = 40) => m.slice(0, n).map((q) => [when(q.from), when(q.to), markWords(q)]);
  const breaks = r.lines[0]?.breaks ?? [], strictest = r.lines[0]?.line;
  if (breaks.length) { heading("Hours over the limit"); text(x.schedule.extend ? `Over ${lineName(breakAt(x.schedule, strictest))}, which starts the count again.` : `Measured against ${lineName(strictest)}.${r.lines.length > 1 ? " A warmer line of the schedule may still hold." : ""}`); table(["From", "To", "What the file shows"], [100, 100, 304], rows(breaks)); if (breaks.length > 40) text(`And ${breaks.length - 40} more in the hour list.`); }
  const asked = best?.questions ?? [];
  heading("Hours an officer may question");
  if (asked.length) { table(["From", "To", "What the file shows"], [100, 100, 304], rows(asked)); if (asked.length > 40) text(`And ${asked.length - 40} more in the hour list.`); } else text("None: no gap over 1 hour, no jump over 0.39 °C in an hour and no silent probe during this count.");
  heading("How the readings were used");
  text(`Files: ${x.files.join(", ") || "none"}. ${x.readings.length} readings from ${r.probes} pulp probes.${x.skipped ? ` ${x.skipped} rows could not be used.` : ""}${x.clashes.length ? ` ${x.clashes.length} readings differed between files, and the warmer one was used.` : ""}`);
  text(x.corrected ? `Ice bath readings were taken off: ${x.ice.map((v, i) => `probe ${i + 1} ${v === null ? "not checked" : deg(v)}`).join(", ")}.` : x.ice.some((v) => v !== null) ? "The files were already corrected for the ice bath, so nothing was taken off here." : "No ice bath readings were given, so the readings are used as they are.");
  if (x.decision) { heading("Officer's decision, as recorded by us"); text(x.decision); }
  if (x.note) { heading("Note"); text(x.note); }
  const todo = next(r);
  if (todo.length) { heading("What to do now"); todo.forEach((s) => text(`-  ${s}`, { gap: 1 })); y -= 6; }
  heading("Rules used");
  for (const l of Object.values(limits)) text(`${l.says} ${sources[l.source].name}, ${l.where}.`, { size: 9, gap: 2 });
  text(`Schedule lines: ${x.schedule.source.map((s) => `${sources[s].name}${sources[s].kind === "copy" ? " (a copy, not the government's own page)" : ""}, ${sources[s].url}`).join("; ")}. Read ${checked}. Compare them with the current USDA Treatment Manual and your import permit.`, { size: 9 });
  const all = doc.getPages();
  all.forEach((p, i) => { const s = safe(`${x.number}, page ${i + 1} of ${all.length}. Coldcount gives a count, not a treatment certificate.`); p.drawText(s, { x: M, y: 30, size: 8, font, color: ink }); });
  return (await doc.save()) as Uint8Array<ArrayBuffer>;
}
