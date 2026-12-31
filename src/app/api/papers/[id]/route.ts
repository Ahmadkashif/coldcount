import type { PaperRow } from "@/product/book";
import { api } from "@/server/api";
import { deleteFile } from "@/server/files";

export const DELETE = api(({ ws, params }) => {
  const paper = ws.data.remove<PaperRow>("paper", params.id, "That report");
  if (ws.data.find("file", paper.file_id)) deleteFile(ws.id, paper.file_id);
  ws.record("paper.deleted", paper.number);
});
