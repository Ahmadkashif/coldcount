import type { ReactNode } from "react";

const fruit = (x: number, y: number, k: number) => <circle key={k} cx={x} cy={y} r="8.4" />;
/** A pallet of open cartons, seen from the side: four layers, fruit showing at the top of each. */
function Pallet({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      {[0, 1, 2, 3].map((row) => <g key={row} transform={`translate(0 ${58 + row * 33})`}>
        <g className="b-fruit">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => fruit(11 + i * 16.4, 9, i))}</g>
        <path d="M0 8h136v24H0z" className="b-carton" /><path d="M68 8v24M24 20h20M92 20h20" className="b-slot" />
      </g>)}
      <path d="M-2 190h140v5H-2zM4 195h14v7H4zM61 195h14v7H61zM118 195h14v7h-14z" className="b-wood" />
    </g>
  );
}
/** One reefer with its side cut away, on deck. Probe tags are given by the page so that they can move with the day. */
export function Reefer({ temps, hot }: { temps: (string | null)[]; hot: boolean[] }): ReactNode {
  const spots = [[196, 92, 30], [640, 126, 30], [1010, 150, 30]] as const;
  return (
    <svg viewBox="0 0 1440 270" className="reefer" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
      <path d="M0 214h1440v56H0z" className="b-sea" />
      <path d="M0 226h1440v12H0z" className="b-deck" />
      {/* neighbours */}
      <path d="M-40 34h96v186h-96z" className="b-next" /><path d="M1392 34h96v186h-96z" className="b-next" />
      <path d="M-20 44v166M0 44v166M20 44v166M40 44v166M1408 44v166M1428 44v166" className="b-rib" />
      {/* body */}
      <path d="M84 22h1278v202H84z" className="b-body" /><path d="M100 36h1066v174H100z" className="b-room" />
      <path d="M100 36h1066v9H100z" className="b-duct" /><path d="M100 203h1066v7H100z" className="b-floor" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <Pallet key={i} x={114 + i * 150} />)}
      {/* machinery end */}
      <path d="M1180 36h168v174h-168z" className="b-unit" />
      <path d="M1196 160h136M1196 172h136M1196 184h136M1196 196h136" className="b-grille" />
      <path d="M84 22h14v202H84zM1348 22h14v202h-14z" className="b-post" />
      {/* probes: a wire from the unit along the ceiling, down into the fruit */}
      {spots.map(([x, y], i) => <path key={i} d={`M1180 ${50 + i * 3}H${x + 14}q-14 0 -14 14V${y}`} className={`b-wire p${i + 1}`} />)}
      {spots.map(([x, y], i) => temps[i] !== undefined && <g key={i} transform={`translate(${x} ${y})`} className={`b-tag${hot[i] ? " hot" : ""}`}><circle r="6" className={`p${i + 1}`} /><rect x="-46" y="10" width="92" height="34" rx="17" /><text y="33">{temps[i] ?? "none"}</text></g>)}
    </svg>
  );
}
