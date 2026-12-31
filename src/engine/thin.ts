import type { Reading } from "./count.ts";

/** At most `n` points for drawing. Each point keeps the warmest reading of its stretch, so a short warm spell always shows. Holes over an hour stay holes. */
export function thin(r: Reading[], n = 400): (Reading & { hole: boolean })[] {
  const size = Math.max(1, Math.ceil(r.length / n)), out: (Reading & { hole: boolean })[] = [];
  for (let i = 0; i < r.length; i += size) {
    const part = r.slice(i, i + size);
    const p = part[0].p.map((_, k) => { const v = part.flatMap((x) => (x.p[k] === null ? [] : [x.p[k]!])); return v.length ? Math.max(...v) : null; });
    let hole = false;
    for (let j = Math.max(1, i); j < i + part.length; j++) if (r[j].t - r[j - 1].t > 61) hole = true;
    out.push({ t: part[0].t, p, hole });
  }
  if (size > 1 && r.length) out.push({ ...r.at(-1)!, hole: false });
  return out;
}
