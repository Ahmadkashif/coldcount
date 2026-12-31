import { type BoxRow, openBox } from "@/product/book";
import { hourList } from "@/product/hours";
import { api, download } from "@/server/api";

export const GET = api(({ ws, params }) => {
  const o = openBox(ws.data, ws.data.get<BoxRow>("box", params.id, "That container"));
  return download(hourList(o), `${o.box.number}-hours.csv`, "text/csv; charset=utf-8");
});
