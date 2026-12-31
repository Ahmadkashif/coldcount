import { expect, test } from "vitest";
import { db } from "@/server/db";
import { newBox } from "./box";
import { Browser } from "./helpers";

test("the sample has a container in every state, with files, reports and history", async () => {
  const s = new Browser();
  await s.ok("POST", "/api/sample");
  const { boxes } = await s.ok("GET", "/api/boxes");
  expect(boxes.map((b: { state: string }) => b.state).sort()).toEqual(["ask", "complete", "completeAsk", "late", "nodata", "ontime", "waiting"]);
  expect(boxes.filter((b: { decision: string }) => b.decision === "accepted")).toHaveLength(1);
  const files = db().prepare("select id, name from file").all() as { id: string; name: string }[];
  expect([files.filter((f) => f.name.endsWith(".pdf")).length, files.filter((f) => f.name.endsWith(".csv")).length]).toEqual([3, 7]);
  for (const f of files) expect((await s.get(`/api/files/${f.id}`)).status).toBe(200);
  expect((db().prepare("select count(*) n from audit").get() as { n: number }).n).toBe(19);
  // There is still room for the visitor's own container.
  expect((await s.post("/api/boxes", newBox())).status).toBe(200);
});
