import { expect, test } from "vitest";
import { db } from "@/server/db";
import { loaded } from "./box";
import { join, signUp } from "./helpers";

test("a member can't delete the probe file or the count sheet of a container", async () => {
  const o = await signUp(), m = await join(o), box = await loaded(o), { paper } = await o.ok("POST", `/api/boxes/${box.id}/papers`);
  const held = (table: string, id: string) => (db().prepare(`select file_id from ${table} where id = ?`).get(id) as { file_id: string }).file_id;
  for (const id of [held("log", box.log), held("paper", paper.id)]) {
    expect((await m.call("DELETE", `/api/files/${id}`)).status).toBe(409);
    expect((await o.get(`/api/files/${id}`)).status).toBe(200);
  }
});
