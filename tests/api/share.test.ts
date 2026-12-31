import { expect, test } from "vitest";
import { db } from "@/server/db";
import { openShare } from "@/server/share";
import { loaded } from "./box";
import { type Person, signUp } from "./helpers";

const tokenIn = (url: string) => url.split("/s/")[1];
async function shared() {
  const p = await signUp(), b = await loaded(p);
  const ask = (what: string, extra = {}) => p.ok("POST", "/api/shares", { kind: "box", id: b.id, do: what, ...extra });
  return { p, b, ask, token: tokenIn((await ask("make")).link.url) };
}
const number = (token: string) => openShare<{ number: string }>(token, "box", "10.9.9.9").row.number;

test("a link opens one container, and the database can't show the link", async () => {
  const { b, ask, token } = await shared();
  expect(token).toMatch(/^[\w-]{22}$/);
  expect(number(token)).toBe(b.number);
  expect(tokenIn((await ask("make")).link.url)).toBe(token);
  for (const t of ["share", "audit", "outbox"]) expect(JSON.stringify(db().prepare(`select * from ${t}`).all())).not.toContain(token);
});

test("switching off, renewing and ending all kill the old address", async () => {
  const { ask, token } = await shared();
  const second = tokenIn((await ask("renew")).link.url);
  expect(second).not.toBe(token);
  expect(() => number(token)).toThrow("does not work any more");
  number(second);
  expect((await ask("stop")).link).toBeNull();
  expect(() => number(second)).toThrow();
  const third = tokenIn((await ask("make")).link.url);
  db().prepare("update share set expires_at = '2020-01-01'").run();
  expect(() => number(third)).toThrow();
});

test("a link stops when its container is deleted", async () => {
  const { p, b, token } = await shared();
  await p.call("DELETE", `/api/boxes/${b.id}`);
  expect(() => number(token)).toThrow();
});

test("nobody can make, stop or see a link to another workspace's container", async () => {
  const { b, token } = await shared(), other: Person = await signUp();
  for (const what of ["make", "renew", "extend", "stop"]) expect([what, (await other.post("/api/shares", { kind: "box", id: b.id, do: what })).status]).toEqual([what, 404]);
  number(token);
});

test("only containers can be shared, and a link opens only its own kind", async () => {
  const { p, b, token } = await shared();
  for (const kind of ["file", "user", "log", "paper"]) expect((await p.post("/api/shares", { kind, id: b.id, do: "make" })).status).toBe(400);
  expect(() => openShare(token, "file", "10.9.9.8")).toThrow("does not work any more");
});
