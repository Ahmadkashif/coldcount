"use client";
import { useState } from "react";

type P = { name: string; monthly: number; containers: number };
const W = 58, H = 50, COLS = 10, ROWS = 4, X0 = 16, Y0 = 60, colours = ["#f47b20", "#fff", "#d6c8e6", "#ffb066"];
/** Slide to the containers you load in a month. The yard fills, and the plan that fits is named. */
export function Yard({ plans, free }: { plans: P[]; free: number }) {
  const [n, set] = useState(8), trial = n <= free, plan = plans.find((p) => p.containers >= n)!;
  return (
    <>
      <div className="quote">
        <div><label htmlFor="boxes">Containers you load in a month: <output htmlFor="boxes">{n}</output></label><input id="boxes" type="range" min={1} max={40} value={n} onChange={(e) => set(+e.target.value)} /></div>
        <p className="sum num" aria-live="polite">${plan.monthly}<small>a month on {plan.name}, ${(plan.monthly / n).toFixed(plan.monthly / n < 10 ? 2 : 0)} a container</small></p>
        <p>{trial ? `Your first ${free} are free for 14 days, so try it before you pay.` : `${plan.name} takes ${plan.containers} new containers a month. ${plan.containers - n ? `You would have room for ${plan.containers - n} more.` : "That is exactly full."}`}</p>
      </div>
      <svg viewBox="0 -190 660 490" className="stackyard" aria-hidden="true">
        <path d="M6 276V-150H654V276M6 -110L46 -150M654 -110L614 -150M6 -164H654" className="c-crane" /><path d={`M${X0 + 8 + ((n - 1) % COLS) * (W + 3.5) - 4} -160h66v26h-66z`} className="c-ground" />
        {Array.from({ length: COLS * ROWS }, (_, i) => { const col = i % COLS, row = Math.floor(i / COLS), x = X0 + 8 + col * (W + 3.5), y = Y0 + (ROWS - 1 - row) * (H + 3), on = i < n, last = i === n - 1; return (
          <g key={i}>{last && <path d={`M${x + 12} -136V${y}M${x + W - 12} -136V${y}`} className="c-cable" />}
            <rect x={x} y={y} width={W} height={H} rx="2" className={on ? "c-end" : "c-empty"} style={on ? { fill: colours[(i * 7 + row) % 4] } : undefined} />
            {on && <><circle cx={x + 20} cy={y + 19} r="10.5" className="c-line" /><path d={`M${x + 20} ${y + 8.5}v21M${x + 9.5} ${y + 19}h21M${x + 38} ${y + 10}h13M${x + 38} ${y + 16}h13M${x + 38} ${y + 22}h13M${x + 7} ${y + 37}h44M${x + 7} ${y + 43}h44`} className="c-line" /></>}</g>); })}
        <path d="M0 272h660v28H0z" className="c-ground" />
      </svg>
    </>
  );
}
