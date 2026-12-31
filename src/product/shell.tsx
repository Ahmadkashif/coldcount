import Link from "next/link";
import type { ReactNode } from "react";
import { Menu } from "@/client/menu";
import { Logo } from "./logo";

export const pages = [["/how-it-works", "How it works"], ["/pricing", "Pricing"], ["/method", "The rules we count by"], ["/help", "Help"]] as const;
export function SiteHead({ quiet, over }: { quiet?: boolean; over?: boolean }) {
  return (
    <header className={`site-head${over ? " over" : ""}`}><div className="wrap">
      <Link className="mark" href="/"><Logo /></Link>
      {!quiet && <Menu>{pages.map(([to, name]) => <Link key={to} href={to}>{name}</Link>)}<Link href="/sign-in">Sign in</Link></Menu>}
    </div></header>
  );
}
export function SiteFoot() {
  return (
    <footer className="site-foot"><div className="wrap">
      <p>Coldcount counts the readings you load against published rules. It is not a treatment certificate and is not part of the U.S. Department of Agriculture. Only an authorized officer can declare a cold treatment complete.</p>
      <nav aria-label="Footer"><ul>{[...pages, ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([to, name]) => <li key={to}><Link href={to} prefetch={false}>{name}</Link></li>)}</ul></nav>
    </div></footer>
  );
}
/** A website page. `narrow` is for forms, `text` for reading, `wide` lays itself out. */
export function Site({ children, narrow, text, wide, over }: { children: ReactNode; narrow?: boolean; text?: boolean; wide?: boolean; over?: boolean }) {
  return <><a className="skip" href="#main">Skip to content</a><SiteHead quiet={narrow} over={over} /><main id="main" tabIndex={-1}>{wide ? children : <div className="wrap"><div className={`page${narrow ? " narrow" : ""}${text ? " text" : ""}`}>{children}</div></div>}</main><SiteFoot /></>;
}
