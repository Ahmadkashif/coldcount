import type { Mark, Result, State } from "./count.ts";
import type { Line, Schedule } from "./rules.ts";

const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Minutes to "Sep 15, 04:00", on the file's own clock. */
export const when = (t: number, year = false) => {
  const d = new Date(t * 60000), two = (n: number) => String(n).padStart(2, "0");
  return `${M[d.getUTCMonth()]} ${d.getUTCDate()}${year ? `, ${d.getUTCFullYear()}` : ""}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
};
export const dayOf = (t: number) => when(t).split(",")[0];
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
export const span = (minutes: number) => {
  const m = Math.round(Math.abs(minutes)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  if (d && h) return `${plural(d, "day")} ${plural(h, "hour")}`;
  if (d) return plural(d, "day");
  return h ? plural(h, "hour") : plural(m, "minute");
};
const f = (n: number) => String(Math.round(n * 100) / 100);
export const lineName = (l: { f: number; c: number }) => `${f(l.f)} °F (${f(l.c)} °C)`;
/** The temperature that breaks a running count. For T107-e it is higher than the one that starts it. */
export const breakAt = (s: Schedule, l: Line) => (s.extend ? { f: s.extend.voidF, c: s.extend.voidC } : l);
/** Two decimals at most, everywhere. A limit has two at most, so it shows exactly as the rule prints it and as we count it. */
export const deg = (c: number) => `${f(c)} °C`;
export const probeNames = (n: number[]) => (n.length === 1 ? `Probe ${n[0] + 1}` : `Probes ${n.map((x) => x + 1).join(" and ").replace(/ and (?=.* and )/g, ", ")}`);

export function markWords(m: Mark): string {
  if (m.kind === "hot") return `${probeNames(m.probes)} read up to ${deg(m.worst!)}${m.from === m.to ? "" : ` for ${span(m.to - m.from)}`}`;
  if (m.kind === "gap") return `No readings for ${span(m.to - m.from)}`;
  if (m.kind === "missing") return `${probeNames(m.probes)} gave no reading${m.from === m.to ? "" : ` for ${span(m.to - m.from)}`}`;
  return `${probeNames(m.probes)} moved ${f(m.worst!)} °C in one hour`;
}

/** Which time zone the readings are in, as far as the probe files say. One entry for each file, empty when it says nothing. */
export function clockSays(clocks: (string | null)[]): string {
  const many = clocks.length > 1, said = [...new Set(clocks.filter((c): c is string => !!c))], silent = clocks.filter((c) => !c).length, lead = `All times are as in the probe ${many ? "files" : "file"}`;
  if (!said.length) return `${lead}. The ${many ? "files don't" : "file doesn't"} say which time zone that is.`;
  if (said.length > 1 && silent) return `${lead}. Some give different time zones (${said.join(", ")}), and the others don't say, so their hours may not line up.`;
  if (said.length > 1) return `${lead}. The files give different time zones (${said.join(", ")}), so their hours may not line up.`;
  if (silent) return `${lead}. Some give them in ${said[0]}, and the others don't say.`;
  return `${lead}, which ${many ? "give" : "gives"} them in ${said[0]}.`;
}

export const stateName: Record<State, string> = { nodata: "No readings yet", waiting: "Not started", ontime: "On course", ask: "Officer decides", late: "Too late", complete: "Count complete", completeAsk: "Complete if accepted" };
export type Tone = "good" | "ask" | "bad" | "quiet";
export const tone: Record<State, Tone> = { nodata: "quiet", waiting: "ask", ontime: "good", ask: "ask", late: "bad", complete: "good", completeAsk: "ask" };

/** State and headline together, without saying the same thing twice. */
export const verdict = (r: Result, s: Schedule) => { const h = answer(r, s).headline, n = stateName[r.state]; return h.startsWith(n) || r.state === "completeAsk" ? h : `${n}: ${h}`; };

/** The answer in one line and what is behind it. Says "count", never "pass": an officer declares the treatment complete. */
export function answer(r: Result, s: Schedule): { headline: string; because: string } {
  const b = r.best, q = b?.questions.filter((m) => m.from >= (b.accepted.start ?? 0)).length ?? 0;
  const some = q === 1 ? "one part of the record" : `${q} parts of the record`;
  if (r.state === "nodata") return { headline: "No readings yet", because: "Load the carrier's probe file to start the count." };
  if (r.finish === null) return { headline: "The count can't start", because: r.warnings[0] ?? "The file has too few probes." };
  if (r.state === "complete") {
    const t = r.bestStrict!;
    return { headline: `Count complete on ${when(t.strict.finish!)}`, because: `${s.extend ? `No probe went over ${lineName(breakAt(s, t.line))}` : `Every probe stayed at or below ${lineName(t.line)}`} for ${t.line.days} days${t.strict.extraMinutes ? ` and ${span(t.strict.extraMinutes)} more` : ""}. Keep the fruit cold until an officer releases it.` };
  }
  if (r.state === "completeAsk") return { headline: "Count complete, if an officer accepts it", because: `The ${b!.line.days} days at ${lineName(b!.line)} were full on ${when(r.finish)}. An officer may question ${some}. If they don't accept it, the count ends on ${when(r.finishStrict!)}.` };
  if (!b) return r.state === "late"
    ? { headline: `At least ${span(r.spare!)} short`, because: `No count is running. Even if every probe were cold now, the shortest count would end on ${when(r.finish)}.` }
    : { headline: "The count hasn't started", because: `It starts when every probe reaches ${lineName(s.lines.at(-1)!)}. The earliest it can end is ${when(r.finish)}.` };
  const base = `The ${b.line.days} days at ${lineName(b.line)} end on ${when(r.finish)}${b.accepted.extraMinutes ? `, with ${span(b.accepted.extraMinutes)} added for warm days` : ""}.`;
  if (r.spare === null) return { headline: `Ends on ${when(r.finish)}`, because: `${base} Add the arrival time to see the days to spare.` };
  if (r.state === "late") return { headline: `${span(r.spare)} short at arrival`, because: base };
  if (r.state === "ask") return { headline: "It depends on an officer", because: `${base} An officer may question ${some}. If they don't accept it, the count ends on ${when(r.finishStrict!)}, ${span(r.spareStrict!)} after arrival.` };
  return { headline: r.spare === 0 ? "Done in the hour of arrival" : `${span(r.spare)} to spare`, because: r.finishStrict !== r.finish ? `${base} If an officer doesn't accept ${some}, it ends on ${when(r.finishStrict!)}, still before arrival.` : base };
}

/** What a person can do about it now. */
export function next(r: Result): string[] {
  const hot = r.lines[0]?.breaks.length;
  if (r.state === "late") return ["Send the carrier the hours below and ask them to check the set point and the warm probe.", "Ask your broker or the treatment officer now if the rest can be done at an approved cold treatment facility in the United States.", "Tell the importer. A booked slot costs less than fruit waiting at the port."];
  if (r.state === "ask" || r.state === "completeAsk") return ["Ask the carrier for the full log of the hours in question.", "Send it to the treatment officer with this report before the ship docks."];
  if (r.state === "waiting") return ["Ask the carrier for the latest file and the set point.", "Check that all pulp probes are plugged in and named."];
  if (r.state === "complete") return ["Keep the set point where it is until an officer releases the fruit.", "Send the report to the importer or broker."];
  if (r.state === "nodata") return [];
  return [hot ? "Ask the carrier what warmed the probe, so it doesn't happen again." : "Load the next file in a day or two.", "Leave the set point where it is until arrival."];
}

export function carrierMessage(x: { number: string; vessel: string; r: Result; s: Schedule; from: string; days: number | null }): { subject: string; text: string } {
  const { r } = x, l = r.best ?? r.lines[0];
  const marks = [...(l?.breaks ?? []), ...(l?.questions ?? [])].sort((a, b) => a.from - b.from);
  const warm = r.lines[0]?.breaks ?? [], shown = marks.length ? marks : warm;
  const ask = r.state === "complete" ? ["Please keep the set point unchanged until release at the port."]
    : ["Please check the set point and the supply air.", ...(shown.some((m) => m.kind === "hot" || m.kind === "missing") ? ["Please check the probes named above."] : []), ...(shown.some((m) => m.kind === "gap" || m.kind === "missing") ? ["Please send the full log for the hours above."] : []), "Please send the latest probe file."];
  return {
    subject: `Container ${x.number}: cold treatment readings`,
    text: [`Hello,`, ``, `This is about container ${x.number}${x.vessel ? ` on ${x.vessel}` : ""}, under cold treatment ${x.s.id}.`, ``,
      ...(shown.length ? ["What the probe file shows, on the file's own clock:", ...shown.slice(0, 12).map((m) => `- ${when(m.from)}: ${markWords(m)}`), ...(shown.length > 12 ? [`- and ${shown.length - 12} more`] : []), ``] : []),
      ...(r.finish !== null ? [`By our count the treatment ${r.state === "complete" ? "count was full" : "ends"} on ${when(r.finish)}.${r.spare !== null && r.spare < 0 ? ` That is ${span(r.spare)} after the ship is due.` : ""}`, ``] : []),
      ...ask, ``, `Thank you,`, x.from].join("\n"),
  };
}
