import { expect, test } from "vitest";
import { askOwner } from "@/product/finished";
import { db } from "@/server/db";
import { loaded } from "./box";
import { join, type Person, signUp } from "./helpers";

const decide = (p: Person, id: string, decision: string) => p.ok("PATCH", `/api/boxes/${id}`, { decision });
async function made(p: Person) {
  const box = await loaded(p), { paper } = await p.ok("POST", `/api/boxes/${box.id}/papers`);
  return { ...box, all: [`/api/papers/${paper.id}`, `/api/logs/${box.log}`, `/api/boxes/${box.id}`] };
}
const lines = (p: Person, action: string) => db().prepare("select user_name, subject from audit where workspace_id = ? and action = ?").all(p.ws, action) as { user_name: string; subject: string }[];

test("a member can delete a container that has no decision, and its papers", async () => {
  const o = await signUp(), m = await join(o), box = await made(o);
  for (const url of box.all) await m.ok("DELETE", url);
  expect(lines(o, "box.deleted")).toHaveLength(1);
});

test("only an owner can delete a decided container or its papers, also after the decision is taken back", async () => {
  const o = await signUp(), m = await join(o), box = await made(o);
  await decide(m, box.id, "accepted");
  const refused = async () => { for (const url of box.all) { const res = await m.call("DELETE", url); expect(res.status).toBe(403); expect((await res.json()).error).toMatch(/Only an owner can [a-z ]+\. Ask person\d+\.$/); } };
  await refused();
  await decide(m, box.id, "none");
  expect(lines(o, "box.reopened")).toEqual([{ user_name: m.email.split("@")[0], subject: box.number }]);
  await refused();
  expect((await o.ok("GET", "/api/boxes")).boxes).toHaveLength(1);
  for (const url of box.all) await o.ok("DELETE", url);
  for (const what of ["paper.deleted", "log.deleted", "box.deleted"]) expect(lines(o, what)[0].subject).toContain(box.number);
});

test("the refusal names every owner", async () => {
  const o = await signUp(), two = await join(o, "owner"); await join(o);
  expect(askOwner({ id: o.ws })).toBe(`Only an owner can delete it. Ask ${o.email.split("@")[0]} or ${two.email.split("@")[0]}.`);
});
