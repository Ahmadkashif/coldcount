import { schedules } from "../engine/rules.ts";
export const scheduleOptions = schedules.map((s) => ({ id: s.id, text: `${s.id}: ${s.lines.map((l) => `${+l.f.toFixed(1)} °F for ${l.days} days`).join(", ")}${s.origin ? ` (${s.origin} only)` : ""}` }));
