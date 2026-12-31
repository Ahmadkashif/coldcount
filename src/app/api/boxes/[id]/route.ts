import type { BoxRow, LogRow, PaperRow } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { BoxChange } from "@/product/input";
import { api } from "@/server/api";
import { deleteFile } from "@/server/files";
import { stopShare } from "@/server/share";

export const PATCH = api(async ({ ws, params, body }) => {
  const before = ws.data.get<BoxRow>("box", params.id, "That container"), change = await body(BoxChange);
  const box = ws.data.update<BoxRow>("box", params.id, change);
  const keys = (Object.keys(change) as (keyof BoxRow)[]).filter((k) => box[k] !== before[k]), part = (b: BoxRow) => Object.fromEntries(keys.map((k) => [k, b[k]]));
  if (keys.length) ws.record(keys.includes("decision") && box.decision === "none" ? "box.reopened" : keys.some((k) => k.startsWith("decision")) ? "box.decided" : "box.changed", box.number, part(before), part(box));
  return { box };
});
export const DELETE = api(({ ws, params }) => {
  const box = ws.data.get<BoxRow>("box", params.id, "That container");
  assertCanDelete(ws, box, `${box.number} has had an officer's decision.`);
  const files = [...ws.data.list<LogRow>("log", { where: { box_id: box.id } }), ...ws.data.list<PaperRow>("paper", { where: { box_id: box.id } })].flatMap((x) => (x.file_id ? [x.file_id] : []));
  stopShare(ws, "box", box.id);
  ws.data.remove("box", box.id);
  for (const id of files) if (ws.data.find("file", id)) deleteFile(ws.id, id);
  ws.record("box.deleted", box.number);
});
