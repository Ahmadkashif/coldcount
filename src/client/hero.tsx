"use client";
import { type ReactNode, useMemo, useState } from "react";
import { count } from "@/engine/count";
import { answer, deg, lineName, tone } from "@/engine/words";
import { demo } from "@/product/demo";
import { Dial } from "@/product/dial";
import { Reefer } from "@/product/box-art";

const DAY = 1440;
/** The visitor moves the day. The same engine that counts a customer's file counts this one, on every move. */
export function Hero({ children }: { children: ReactNode }) {
  const [day, set] = useState(8);
  const now = demo.loaded + day * DAY;
  const { seen, r } = useMemo(() => { const seen = demo.readings.filter((x) => x.t <= now); return { seen, r: count(seen, demo.schedule, demo.arrival) }; }, [now]);
  const last = seen.at(-1)!, said = answer(r, demo.schedule), limit = r.best?.line.c ?? 2.22, restarted = r.lines.filter((l) => l.accepted.runs.length > 1);
  return (
    <div className="hero">
      <div className="wrap">
        <div className="say">{children}
          <div className="turn">
            <label htmlFor="day">Turn the chart: <output htmlFor="day">day {day}</output></label>
            <input id="day" type="range" min={1} max={20} step={1} value={day} onChange={(e) => set(+e.target.value)} />
          </div>
        </div>
        <div className="clock">
          <Dial readings={seen} result={r} schedule={demo.schedule} arrival={demo.arrival} points={240} ends={demo.arrival + 1.5 * DAY} label={`Round chart of three probes up to day ${day}`} />
          <div className={`verdict ${tone[r.state]}`} aria-live="polite">
            <strong>{said.headline}</strong>
            <span>{day < 2 ? "Fruit is still cooling." : restarted.length ? `Probe 3 went warm on day 7. ${restarted.map((l) => `${l.line.f} °F`).join(" and ")} began again. ${r.best && !restarted.includes(r.best) ? `${r.best.line.f} °F held.` : ""}` : `Fastest line now: ${r.best ? lineName(r.best.line) : "none"}, ${r.best?.line.days} days.`}</span>
          </div>
        </div>
      </div>
      <Reefer temps={last.p.map((v) => (v === null ? null : deg(v)))} hot={last.p.map((v) => v !== null && v > limit)} />
    </div>
  );
}
