import type { Reading } from "./count.ts";

export type Unit = "C" | "F";
export type Order = "dmy" | "mdy";
/** Which columns hold what. `time` is null when date and time share a column. */
export type Match = { header: number; date: number | null; time: number | null; probes: number[]; unit: Unit | null; order: Order | null };
export type Read = {
  match: Match; headers: string[]; sample: string[][];
  /** What the user has to say before the file can be read. */
  ask: ("columns" | "unit" | "order")[];
  why: { unit: string | null; order: string | null };
  readings: Reading[]; skipped: { row: number; why: string }[]; everyMinutes: number | null;
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ES: Record<string, number> = { ene: 1, abr: 4, ago: 8, set: 9, dic: 12 };
const month = (s: string) => { const k = s.slice(0, 3).toLowerCase(); return MONTHS.indexOf(k) + 1 || ES[k] || 0; };
const pad = (y: number) => (y < 100 ? 2000 + y : y);

type Day = { y: number; a: number; b: number; fixed: boolean };
/** A date anywhere in the text. `fixed` means the order is certain: then a is the month and b the day. */
function findDay(s: string): Day | null {
  let m = /(?:^|[^\d])(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(s);
  if (m) return { y: +m[1], a: +m[2], b: +m[3], fixed: true };
  m = /(?:^|[^\d])(\d{1,2})[-/. ]([A-Za-zÀ-ú]{3,10})\.?[-/., ]+(\d{4}|\d{2})(?!\d)/.exec(s);
  if (m && month(m[2])) return { y: pad(+m[3]), a: month(m[2]), b: +m[1], fixed: true };
  m = /\b([A-Za-z]{3,10})\.? (\d{1,2}),? (\d{4})\b/.exec(s);
  if (m && month(m[1])) return { y: +m[3], a: month(m[1]), b: +m[2], fixed: true };
  m = /(?:^|[^\d])(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(s);
  if (m) return { y: pad(+m[3]), a: +m[1], b: +m[2], fixed: false };
  return null;
}
function findTime(s: string): number | null {
  const m = /(?:^|[^\d:])([01]?\d|2[0-4])[:.h]([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?\s*([AaPp]\.?\s?[Mm])?/.exec(s);
  if (!m) return null;
  let h = +m[1];
  if (m[3]) { if (h < 1 || h > 12) return null; h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0); }
  return h * 60 + +m[2];
}
const minutes = (y: number, mo: number, d: number) => {
  const t = Date.UTC(y, mo - 1, d), back = new Date(t);
  return y > 1990 && y < 2100 && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d ? t / 60000 : null;
};
const dayMinutes = (d: Day, order: Order) => (d.fixed || order === "mdy" ? minutes(d.y, d.a, d.b) : minutes(d.y, d.b, d.a));
/** Excel keeps dates as days since 1899-12-30. */
const serial = (s: string) => (/^\d{5}(\.\d+)?$/.test(s.trim()) && +s > 36000 && +s < 73000 ? Math.round((+s - 25569) * 1440) : null);
const withoutDay = (s: string) => s.replace(/\d{4}[-/.]\d{1,2}[-/.]\d{1,2}T?|\d{1,2}[-/. ][A-Za-zÀ-ú0-9]{1,10}[-/.,\s]+\d{2,4}|[A-Za-z]{3,10}\.? \d{1,2},? \d{4}/, " ");

export function number(s: string): number | null {
  const m = /^\s*([+-−]?\s?\d{1,3}(?:[.,]\d+)?)\s*°?\s*[CF]?\s*$/i.exec(s.replace("−", "-"));
  return m ? +m[1].replace(",", ".").replace(/\s/g, "") : null;
}

const PROBE = /\b(usda|pulp|pulpa|sonda|probe|prb|cargo|ct)\b|^\s*(usda|probe|sonda|p|pp|t)\s*[-_#]?\s*[1-8]\b|usda\s*[-_#]?\s*[1-8]|probe\s*[-_#]?\s*[1-8]/i;
const NOT_PROBE = /supply|return|set\s?-?point|ambient|humid|hum\b|%|\bsp\b|\brh\b|suministro|retorno|consigna|alarm|batter|event|calib|voltage|current|co2|o2|defrost/i;
const DATE = /date|fecha|day|timestamp/i, TIME = /time|hora|hour|timestamp/i;

const UTC = /\b(?:UTC|GMT)(?:\s?([+-])\s?(\d{1,2})(?::?(\d{2}))?(?!\d))?|\bzulu\b/i, NAMED = /\b(?:EST|EDT|CST|CDT|MST|MDT|PST|PDT|CET|CEST|BST)\b/, LOCAL = /\blocal(?: |$|\))|\bhora local\b/i;
const offset = (sign: string, h: string, m = "00") => (+h || +m ? `UTC${sign}${+h}${+m ? `:${m}` : ""}` : "UTC");
/** What the words of a heading say about the clock. */
function clockWords(s: string, timed: boolean): string | null {
  const u = UTC.exec(s);
  if (u) return u[1] ? offset(u[1], u[2], u[3]) : "UTC";
  return timed ? (NAMED.exec(s)?.[0] ?? (LOCAL.test(s) ? "local time" : null)) : null;
}
/** The time zone the file gives for its own times, such as "UTC" or "local time", or "UTC-5 and UTC-4" when the clock changed on the way. Empty when it gives none. */
export function clockOf(raw: string[][], m: Pick<Match, "header" | "date" | "time">): string {
  const rows = toRows(raw), cols = [m.time, m.date].filter((i): i is number => i !== null), one = (all: (string | null)[]) => { const s = [...new Set(all.filter((x) => x !== null))]; return s.length ? s.join(" and ") : null; };
  const heads = one(cols.map((i) => clockWords(rows[m.header]?.[i] ?? "", true)));
  const cells = () => one(rows.slice(m.header + 1).flatMap((r) => cols.map((i) => { const z = /\d:\d{2}(?::\d{2}(?:\.\d+)?)?\s?(?:(Z)\b|([+-])(\d{2}):?(\d{2})(?!\d))/.exec(r[i] ?? ""); return z ? (z[1] ? "UTC" : offset(z[2], z[3], z[4])) : clockWords(r[i] ?? "", false); })));
  // Above the heading only a line about the readings counts, not the hour at which someone printed the file.
  const top = () => { const s = [...new Set(rows.slice(0, m.header).map((r) => r.join(" ")).filter((x) => /time ?zone|\bclock\b|\btimes\b/i.test(x)).map((x) => clockWords(x, true)).filter((x) => x !== null))]; return s.length === 1 ? s[0]! : null; };
  return heads ?? cells() ?? top() ?? "";
}

/** One line as cells. Reports made for paper have no separators, only wide gaps. */
export function toRows(rows: string[][]): string[][] {
  if (rows.some((r) => r.filter((c) => c.trim()).length >= 3)) return rows;
  return rows.map((r) => r.join(" ").trim().split(/\s{2,}|\t/));
}

function guess(rows: string[][]): Match {
  const look = rows.slice(0, 80);
  let header = -1, best = 0;
  look.forEach((r, i) => {
    const probes = r.filter((c) => PROBE.test(c) && !NOT_PROBE.test(c) && number(c) === null).length;
    const when = r.some((c) => DATE.test(c) || TIME.test(c)) ? 1 : 0;
    const score = probes * 2 + when;
    if (r.length >= 3 && score > best && (probes >= 1 && when)) { best = score; header = i; }
  });
  if (header < 0) header = Math.max(0, look.findIndex((r, i) => r.length >= 3 && look[i + 1]?.some((c) => findDay(c) || serial(c) !== null)));
  const h = rows[header] ?? [], body = rows.slice(header + 1, header + 60);
  const share = (i: number, f: (s: string) => boolean) => body.filter((r) => f(r[i] ?? "")).length / Math.max(1, body.length);
  const cols = Math.max(0, ...body.map((r) => r.length), h.length);
  let date: number | null = null, time: number | null = null;
  for (let i = 0; i < cols && date === null; i++) if (share(i, (s) => !!findDay(s) || serial(s) !== null) > 0.5) date = i;
  if (date === null || share(date, (s) => findTime(withoutDay(s)) !== null || /\.\d/.test(s) && serial(s) !== null) < 0.5) {
    for (let i = 0; i < cols && time === null; i++) if (i !== date && share(i, (s) => findTime(s) !== null && !findDay(s)) > 0.5 && (TIME.test(h[i] ?? "") || share(i, (s) => /:/.test(s)) > 0.5)) time = i;
  }
  const probes: number[] = [];
  for (let i = 0; i < cols; i++) if (i !== date && i !== time && PROBE.test(h[i] ?? "") && !NOT_PROBE.test(h[i] ?? "") && share(i, (s) => number(s) !== null) > 0) probes.push(i);
  return { header, date, time, probes, unit: null, order: null };
}

function unitOf(rows: string[][], m: Match, values: number[]): { unit: Unit | null; why: string | null } {
  const head = m.probes.map((i) => rows[m.header]?.[i] ?? "").join(" ");
  const top = rows.slice(0, m.header + 1).flat().join(" ");
  const c = /°\s?C\b|\(C\)|\bdeg\.?\s?C\b|centigrade|celsius|_C\b/i, f = /°\s?F\b|\(F\)|\bdeg\.?\s?F\b|fahrenheit|_F\b/i;
  for (const [text, where] of [[head, "the probe headings"], [top, "the top of the file"]] as const)
    if (c.test(text) !== f.test(text)) return { unit: c.test(text) ? "C" : "F", why: `${where} say so` };
  if (!values.length) return { unit: null, why: null };
  const mid = [...values].sort((x, y) => x - y)[values.length >> 1];
  if (mid >= -3 && mid <= 12) return { unit: "C", why: `most readings are near ${mid}, which would be frozen fruit in °F` };
  if (mid >= 28 && mid <= 55) return { unit: "F", why: `most readings are near ${mid}, which would be hot fruit in °C` };
  return { unit: null, why: null };
}

/** How many things a row says. "Sep 14, 2026" may have been cut at its comma, so a lone year doesn't count. */
const said = (r: string[]) => { const c = r.filter((x) => x.trim()); return c.length - (c.some((x) => /^\s*(19|20)\d\d\s*$/.test(x)) ? 1 : 0); };

/** Reads a carrier's or logger's file. Whatever the file doesn't settle is put in `ask`, not assumed. */
export function readLog(raw: string[][], given: Partial<Match> = {}): Read {
  const rows = toRows(raw);
  const m: Match = { ...guess(rows), ...Object.fromEntries(Object.entries(given).filter(([k, v]) => v !== undefined && (v !== null || k === "date" || k === "time"))) };
  const body = rows.slice(m.header + 1);
  const headers = Array.from({ length: Math.max(rows[m.header]?.length ?? 0, ...body.slice(0, 40).map((r) => r.length), 0) }, (_, i) => rows[m.header]?.[i]?.trim() || `Column ${i + 1}`);
  const ask: Read["ask"] = [];
  const skipped: Read["skipped"] = [];

  // A report may give the date once as a heading, then only times.
  type Row = { row: number; day: Day | null; at: number | null; time: number | null; p: (number | null)[] };
  const got: Row[] = [];
  let heading: Day | null = null;
  if (m.date === null) for (const r of rows.slice(0, m.header + 1)) { const d = said(r) <= 2 ? findDay(r.join(" ")) : null; if (d && !/\bto\b|\bon\b/i.test(r.join(" "))) heading = d; }
  if (m.probes.length) body.forEach((r, i) => {
    const row = m.header + i + 2, filled = r.filter((c) => c.trim()).length;
    const p = m.probes.map((c) => number(r[c] ?? ""));
    if (m.date === null && said(r) <= 2 && findDay(r.join(" "))) { heading = findDay(r.join(" ")); return; }
    const when = m.date === null ? "" : r[m.date] ?? "", at = serial(when);
    const day = m.date === null ? heading : findDay(when);
    const time = m.time !== null ? findTime(r[m.time] ?? "") : at !== null ? 0 : findTime(withoutDay(when));
    if (at === null && !day) { if (p.some((v) => v !== null) && filled > 2) skipped.push({ row, why: "no date" }); return; }
    if (time === null) { skipped.push({ row, why: "no time" }); return; }
    got.push({ row, day, at: at === null ? null : at + (m.time !== null ? time : 0), time, p });
  });

  const values = got.flatMap((g) => g.p.filter((v) => v !== null));
  if (!m.probes.length || (m.date === null && !heading) || !got.length) ask.push("columns");
  const u = unitOf(rows, m, values);
  let why: Read["why"] = { unit: m.unit ? null : u.why, order: null };
  m.unit ??= u.unit;
  if (!m.unit && values.length) ask.push("unit");

  const loose = got.filter((g) => g.day && !g.day.fixed).map((g) => g.day!);
  if (!m.order && loose.length) {
    const fits = (["dmy", "mdy"] as const).map((order) => {
      const days = [...new Set(loose.map((d) => dayMinutes(d, order)))];
      const steps = days.map((d, i) => (i && d !== null && days[i - 1] !== null ? Math.abs(d - days[i - 1]!) / 1440 : 0));
      return { order, valid: !days.includes(null), days: days.length, step: Math.max(...steps) };
    });
    const ok = fits.filter((f) => f.valid);
    if (ok.length === 1) { m.order = ok[0].order; why = { ...why, order: "the other order gives dates that don't exist" }; }
    else if (ok.length === 2 && ok[0].days > 1) {
      const [near, far] = ok.sort((x, y) => x.step - y.step);
      if (near.step <= 7 && far.step >= 27) { m.order = near.order; why = { ...why, order: "the other order jumps by months between rows" }; }
    }
    if (!m.order) ask.push("order");
  }

  const readings: Reading[] = [];
  if (!ask.length) {
    const seen = new Map<number, Reading>();
    for (const g of got) {
      const base = g.at ?? (g.day ? dayMinutes(g.day, m.order ?? "mdy") : null);
      if (base === null) { skipped.push({ row: g.row, why: "that date doesn't exist" }); continue; }
      if (g.p.every((v) => v === null)) { skipped.push({ row: g.row, why: "no probe reading" }); }
      const t = g.at ?? base + g.time!;
      const p = g.p.map((v) => {
        if (v === null) return null;
        const c = m.unit === "F" ? (v - 32) / 1.8 : v;
        return c < -40 || c > 60 ? null : Math.round(c * 1e5) / 1e5;
      });
      const was = seen.get(t);
      if (was) { was.p = was.p.map((v, i) => (v === null ? p[i] : p[i] === null ? v : Math.max(v, p[i]!))); skipped.push({ row: g.row, why: "same time as another row, the warmer reading was kept" }); }
      else { const one = { t, p }; seen.set(t, one); readings.push(one); }
    }
    readings.sort((x, y) => x.t - y.t);
  }
  const steps = readings.slice(1).map((x, i) => x.t - readings[i].t).sort((x, y) => x - y);
  return { match: m, headers, sample: body.filter((r) => r.filter((c) => c.trim()).length > 1).slice(0, 5), ask, why, readings, skipped, everyMinutes: steps.length ? steps[steps.length >> 1] : null };
}

export type Clash = { t: number; probe: number; kept: number; other: number };
/** Joins the files of one container. An hour in two files counts once. Where they disagree the warmer reading is kept and listed. */
export function join(files: Reading[][]): { readings: Reading[]; clashes: Clash[]; repeated: number } {
  const all = new Map<number, Reading>(), clashes: Clash[] = [];
  let repeated = 0;
  for (const file of files) for (const r of file) {
    const was = all.get(r.t);
    if (!was) { all.set(r.t, { t: r.t, p: [...r.p] }); continue; }
    repeated++;
    r.p.forEach((v, i) => {
      const old = was.p[i] ?? null;
      if (v === null) return;
      if (old !== null && Math.abs(old - v) > 0.011) clashes.push({ t: r.t, probe: i, kept: Math.max(old, v), other: Math.min(old, v) });
      was.p[i] = old === null ? v : Math.max(old, v);
    });
  }
  return { readings: [...all.values()].sort((x, y) => x.t - y.t), clashes, repeated };
}

/** Takes off what each probe read in ice water, which is 0 °C. A null means that probe wasn't checked. */
export const correct = (r: Reading[], ice: (number | null)[]) => (ice.some((v) => v) ? r.map(({ t, p }) => ({ t, p: p.map((v, i) => (v === null ? null : Math.round((v - (ice[i] ?? 0)) * 1e5) / 1e5)) })) : r);
