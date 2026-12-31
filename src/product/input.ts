import { z } from "zod";
import { containerNumber } from "@/engine/container";
import { scheduleIds } from "@/engine/rules";
import type { Match } from "@/engine/read";

const text = (max: number) => z.string().trim().max(max, "That is too long");
const arrive = z.union([z.literal("").transform(() => null), z.null(), z.string().regex(/^20\d\d-\d\d-\d\dT\d\d:\d\d$/, "Give a date and a time").refine((s) => !Number.isNaN(Date.parse(`${s}Z`)), "Give a real date")]);
const fields = {
  number: z.string().transform((s, ctx) => {
    const c = containerNumber(s);
    if (!c.ok) { ctx.addIssue({ code: "custom", message: /^[A-Z]{4}\d{7}$/.test(c.number) ? "The last digit doesn't fit this container number. Check for a typo." : "Use four letters and seven digits, such as CSQU3054383" }); return z.NEVER; }
    return c.number;
  }),
  fruit: text(60).min(1, "Pick the fruit"), origin: text(60).min(2, "Name the country"), vessel: text(100), port: text(100), arrive,
  schedule: z.enum(scheduleIds, "Pick the schedule on the import permit"), note: text(2000),
};
export const NewBox = z.object({ ...fields, vessel: fields.vessel.default(""), port: fields.port.default(""), note: fields.note.default(""), destination: z.literal("US", "We only know the United States rules. Other countries have their own.").default("US") });
export const BoxChange = z.object({
  ...fields,
  ice: z.array(z.number().min(-3, "An ice bath reading is near 0 °C").max(3, "An ice bath reading is near 0 °C").nullable()).max(8),
  decision: z.enum(["none", "accepted", "rejected"]), decision_by: text(100), decision_on: z.union([z.literal("").transform(() => null), z.null(), z.iso.date("Give a real date")]), decision_note: text(1000),
}).partial();
export const LogChange = z.object({ corrected: z.boolean() });
const col = z.number().int().min(0).max(200);
export const matchOf = (s: string): Partial<Match> => (s ? z.object({ header: col.optional(), date: col.nullish(), time: col.nullish(), probes: z.array(col).min(1).max(8).optional(), unit: z.enum(["C", "F"]).nullish(), order: z.enum(["dmy", "mdy"]).nullish() }).parse(JSON.parse(s)) as Partial<Match> : {});
