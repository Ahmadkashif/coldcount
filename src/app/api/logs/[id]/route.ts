import type { BoxRow, LogRow } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { LogChange } from "@/product/input";
import { api } from "@/server/api";
import { deleteFile } from "@/server/files";

export const PATCH = api(async ({ ws, params, body }) => {
  const log = ws.data.update<LogRow>("log", params.id, await body(LogChange), "That probe file");
  ws.record("log.changed", log.name);
  return { log: { id: log.id, corrected: !!log.corrected } };
});
export const DELETE = api(({ ws, params }) => {
  const log = ws.data.get<LogRow>("log", params.id, "That probe file");
  const box = ws.data.get<BoxRow>("box", log.box_id);
  assertCanDelete(ws, box, `${box.number} has had an officer's decision.`);
  ws.data.remove("log", log.id);
  if (log.file_id && ws.data.find("file", log.file_id)) deleteFile(ws.id, log.file_id);
  ws.record("log.deleted", `${log.name} from ${box.number}`);
});
