import { NewBox } from "@/product/input";
import { type BoxRow, openAll } from "@/product/book";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
import { assertRoom } from "@/server/plans";

export const POST = api(async ({ ws, body }) => {
  const { destination: _, ...given } = await body(NewBox);
  if (ws.data.list<BoxRow>("box", { where: { number: given.number } }).some((b) => b.arrive === given.arrive)) throw new Oops(409, "This container with the same arrival is already in your list.");
  assertRoom(ws.id, "containers");
  const box = ws.data.insert<BoxRow>("box", given);
  ws.record("box.added", box.number);
  return { box };
});
/** Every container with where its count stands. */
export const GET = api(({ ws }) => ({ boxes: openAll(ws.data).map(({ box, result: r }) => ({ ...box, state: r.state, finish: r.finish, finishStrict: r.finishStrict, spare: r.spare })) }));
