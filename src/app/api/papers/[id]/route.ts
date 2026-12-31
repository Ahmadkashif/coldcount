import type { BoxRow, PaperRow } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { api } from "@/server/api";
import { deleteFile } from "@/server/files";

export const DELETE = api(({ ws, params }) => {
  const paper = ws.data.get<PaperRow>("paper", params.id, "That report");
  const box = ws.data.get<BoxRow>("box", paper.box_id);
  assertCanDelete(ws, box, `${box.number} has had an officer's decision.`);
  ws.data.remove("paper", paper.id);
  if (ws.data.find("file", paper.file_id)) deleteFile(ws.id, paper.file_id);
  ws.record("paper.deleted", paper.number);
});
