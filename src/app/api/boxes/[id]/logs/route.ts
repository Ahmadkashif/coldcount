import type { BoxRow, LogRow } from "@/product/book";
import { matchOf } from "@/product/input";
import { rowsOf, storeLog, summary } from "@/product/logs";
import { clockOf, readLog } from "@/engine/read";
import { api, form } from "@/server/api";
import { Oops } from "@/server/errors";
import { saveFile } from "@/server/files";

/** Reads a probe file. Without save=1 it only shows what it found, so the person can put it right first. */
export const POST = api(async ({ ws, req, params }) => {
  const box = ws.data.get<BoxRow>("box", params.id, "That container");
  const f = await form(req);
  const given = f.get("file"), file = given instanceof File && given.size ? given : null, pasted = String(f.get("text") ?? "");
  let match: ReturnType<typeof matchOf>;
  try { match = matchOf(String(f.get("match") ?? "")); } catch { throw new Oops(400, "The column choices could not be read. Pick them again."); }
  const rows = await rowsOf(file, pasted), read = readLog(rows, match);
  if (!f.get("save")) return summary(read);
  if (read.ask.length) throw new Oops(400, "Answer the questions about the file first.");
  if (!read.readings.length) throw new Oops(400, "We found no readings in that file. Check the columns and try again.");
  const others = ws.data.list<LogRow>("log", { where: { box_id: box.id } }), width = read.readings[0].p.length, was = others[0] && JSON.parse(others[0].names).length;
  if (was && was !== width) throw new Oops(400, `The files already loaded have ${was} probes and this one has ${width}. Pick the same probes in the same order.`);
  const saved = await saveFile(ws.id, ws.userId, file ?? { name: `${box.number}-pasted.csv`, bytes: new TextEncoder().encode(pasted) });
  const log = storeLog(ws.data, box, read, { name: saved.name, fileId: saved.id, by: ws.user.name, corrected: f.get("corrected") === "1", clock: clockOf(rows, read.match) });
  ws.record("log.loaded", `${log.name} for ${box.number}`);
  return { log: { id: log.id }, readings: read.readings.length };
});
