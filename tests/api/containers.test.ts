import { strToU8 } from "fflate";
import { beforeEach, expect, test } from "vitest";
import { writeXlsx } from "@/engine/table";
import { db } from "@/server/db";
import { file, form, loaded, newBox, state, T0 } from "./box";
import { lastMail, type Person, signUp } from "./helpers";

let p: Person;
beforeEach(async () => { p = await signUp(); });
const at = (day: number, hour: number) => T0 - 360 + (day * 24 + hour) * 60;

test("a file is shown first and saved only when asked", async () => {
  const { box } = await p.ok("POST", "/api/boxes", newBox());
  const look = await p.ok("POST", `/api/boxes/${box.id}/logs`, form(file(48)));
  expect(look).toMatchObject({ count: 49, every: 60, ask: [], match: { unit: "C", probes: [4, 5, 6] } });
  expect((await state(p, box.id)).state).toBe("nodata");
  await p.ok("POST", `/api/boxes/${box.id}/logs`, form(file(48), { save: "1" }));
  expect((await state(p, box.id)).state).toBe("ontime");
});

test("a second file joins the first, and repeated hours count once", async () => {
  const b = await loaded(p, 100), one = await state(p, b.id);
  await p.ok("POST", `/api/boxes/${b.id}/logs`, form(file(200), { save: "1" }));
  const two = await state(p, b.id);
  expect(two.finish).toBe(one.finish);
  const hours = (await (await p.get(`/api/boxes/${b.id}/hours`)).text()).trim().split("\r\n");
  expect(hours.filter((l) => /^"?20\d\d-/.test(l))).toHaveLength(201);
});

test("ice bath readings move the count once, and not in a file that has them off already", async () => {
  // Probe 3 sits at 1.3 and reads 0.3 in ice water, so the fruit is at 1.0: under 34 °F only when corrected.
  const b = await loaded(p, 120, {}, { base: [0.4, 0.6, 1.3] }), raw = await state(p, b.id);
  await p.ok("PATCH", `/api/boxes/${b.id}`, { ice: [0, 0, 0.3] });
  const fixed = await state(p, b.id);
  expect(fixed.finish).toBeLessThan(raw.finish);
  await p.ok("PATCH", `/api/logs/${b.log}`, { corrected: true });
  expect((await state(p, b.id)).finish).toBe(raw.finish);
});

test("units and dates that could be read two ways are asked about", async () => {
  const { box } = await p.ok("POST", "/api/boxes", newBox()), url = `/api/boxes/${box.id}/logs`;
  const text = `Date,Time,USDA1,USDA2,USDA3\n03/04/2026,01:00,18,18,18\n03/04/2026,02:00,18,18,18\n`;
  const look = await p.ok("POST", url, form(text));
  expect(look.ask.sort()).toEqual(["order", "unit"]);
  expect((await p.post(url, form(text, { save: "1" }))).status).toBe(400);
  const settled = await p.ok("POST", url, form(text, { match: JSON.stringify({ unit: "C", order: "dmy" }) }));
  expect([settled.ask, settled.first]).toEqual([[], expect.stringContaining("Apr 3")]);
});

test("pasted rows and Excel files work, other files say what to do", async () => {
  const { box } = await p.ok("POST", "/api/boxes", newBox()), url = `/api/boxes/${box.id}/logs`;
  const f = new FormData(); f.set("text", file(30));
  expect((await p.ok("POST", url, f)).count).toBe(31);
  const rows = file(30).trim().split("\r\n").map((l) => l.split(","));
  const x = new FormData(); x.set("file", new File([writeXlsx([{ name: "Log", rows }])], "log.xlsx"));
  expect((await p.ok("POST", url, x)).count).toBe(31);
  for (const [bytes, says] of [["%PDF-1.4", "PDF"], ["\u00d0\u00cf", ".xls"], ["ab\u0000cd", "closed format"]] as const) {
    const g = new FormData(); g.set("file", new File([bytes === "\u00d0\u00cf" ? new Uint8Array([0xd0, 0xcf, 1]) : strToU8(bytes)], "log.dat"));
    const res = await p.post(url, g);
    expect([res.status, (await res.json()).error]).toEqual([415, expect.stringContaining(says)]);
  }
  expect((await p.post(url, new FormData())).status).toBe(400);
});

test("only the United States, only real numbers, and no container twice", async () => {
  expect(await (await p.post("/api/boxes", newBox({ destination: "Japan" }))).json()).toMatchObject({ error: expect.stringContaining("only know the United States") });
  const b = newBox();
  await p.ok("POST", "/api/boxes", b);
  expect((await p.post("/api/boxes", b)).status).toBe(409);
  expect((await p.post("/api/boxes", { ...b, arrive: "2026-12-01T08:00" })).status).toBe(200);
});

test("a warm day restarts the cold line, a gap gives two dates", async () => {
  const warm = await loaded(p, 200, {}, { warm: [{ probe: 2, at: 150, hours: 12, by: 1.1 }] });
  expect(await state(p, warm.id)).toMatchObject({ state: "ontime" });
  const gap = await state(p, (await loaded(p, 200, {}, { gaps: [{ at: 150, hours: 4 }] })).id);
  expect(gap.finishStrict).toBeGreaterThan(gap.finish);
});

test("a report is a PDF that stays, and goes with its container", async () => {
  const b = await loaded(p, 480);
  const { paper, url } = await p.ok("POST", `/api/boxes/${b.id}/papers`);
  expect(paper.headline).toMatch(/^Count complete/);
  expect(Buffer.from(await (await p.get(url)).arrayBuffer()).subarray(0, 5).toString()).toBe("%PDF-");
  await p.ok("PATCH", `/api/boxes/${b.id}`, { decision: "accepted", decision_by: "Port office", decision_on: "2026-09-21" });
  expect(db().prepare("select action from audit where workspace_id = ? order by id desc limit 1").get(p.ws)).toEqual({ action: "box.decided" });
  await p.call("DELETE", `/api/boxes/${b.id}`);
  expect((await p.get(url)).status).toBe(404);
  for (const t of ["log", "paper", "file"]) expect(db().prepare(`select count(*) n from ${t} where workspace_id = ?`).get(p.ws)).toEqual({ n: 0 });
});

test("removing the wrong file brings the old count back", async () => {
  const b = await loaded(p, 100), before = await state(p, b.id);
  const { log } = await p.ok("POST", `/api/boxes/${b.id}/logs`, form(file(60, { base: [6, 6, 6] }, at(6, 0)), { save: "1" }));
  expect((await state(p, b.id)).state).not.toBe(before.state);
  await p.call("DELETE", `/api/logs/${log.id}`);
  expect(await state(p, b.id)).toMatchObject({ state: before.state, finish: before.finish });
});

test("files with another number of probes are refused", async () => {
  const b = await loaded(p, 40);
  const res = await p.post(`/api/boxes/${b.id}/logs`, form(file(50), { save: "1", match: JSON.stringify({ probes: [4, 5] }) }));
  expect([res.status, (await res.json()).error]).toEqual([400, expect.stringContaining("have 3 probes")]);
});

test("a contact message reaches the owner's address or the outbox", async () => {
  process.env.CONTACT_EMAIL = "owner@example.com";
  await p.ok("POST", "/api/contact", { name: "Visitor", email: "visitor@example.com", message: "Does this read our file?" });
  expect(lastMail("owner@example.com")?.body).toContain("Does this read our file?");
  delete process.env.CONTACT_EMAIL;
});
