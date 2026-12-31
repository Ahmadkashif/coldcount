import type { Reading } from "./count.ts";

export type Voyage = {
  /** Minutes since 1970 of the first reading. */
  start: number; hours: number;
  /** Where each probe settles, °C. */
  base: number[];
  /** How warm the fruit was when loaded, °C. */
  loaded?: number;
  /** A probe that warms up and cools down again. */
  warm?: { probe: number; at: number; hours: number; by: number }[];
  /** Hours with no readings at all. */
  gaps?: { at: number; hours: number }[];
  /** Hours when one probe gave nothing. */
  silent?: { probe: number; at: number; hours: number }[];
};

/** Made-up hourly readings for the sample and the home page. The same input always gives the same voyage. */
export function voyage({ start, hours, base, loaded = 9, warm = [], gaps = [], silent = [] }: Voyage): Reading[] {
  const out: Reading[] = [];
  for (let h = 0; h <= hours; h++) {
    if (gaps.some((g) => h > g.at && h < g.at + g.hours)) continue;
    out.push({
      t: start + h * 60,
      p: base.map((b, i) => {
        if (silent.some((s) => s.probe === i && h >= s.at && h < s.at + s.hours)) return null;
        const cool = (loaded - b + i * 0.6) * Math.exp(-h * (0.19 - i * 0.012));
        const drift = 0.09 * Math.sin(h / 11 + i * 2) + 0.05 * Math.sin(h / 3.7 + i);
        const up = warm.filter((w) => w.probe === i && h >= w.at && h <= w.at + w.hours).reduce((n, w) => n + w.by * Math.sin((Math.PI * (h - w.at)) / w.hours), 0);
        return Math.round((b + cool + drift + up) * 10) / 10;
      }),
    });
  }
  return out;
}
