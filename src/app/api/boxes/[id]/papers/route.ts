import { type BoxRow, openBox } from "@/product/book";
import { makePaper } from "@/product/papers";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const POST = api(async ({ ws, params }) => {
  const o = openBox(ws.data, ws.data.get<BoxRow>("box", params.id, "That container"));
  if (!o.readings.length) throw new Oops(400, "Load a probe file first.");
  const paper = await makePaper({ id: ws.id, userId: ws.userId, data: ws.data, sample: ws.sample }, o, ws.user.name);
  ws.record("paper.made", o.box.number);
  return { paper, url: `/api/files/${paper.file_id}` };
});
