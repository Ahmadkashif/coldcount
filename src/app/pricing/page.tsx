import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Yard } from "@/client/yard";
import { Site } from "@/product/shell";

export const metadata: Metadata = { title: "Pricing", description: "$149 a month for ten new containers, $449 for forty. Three containers free for 14 days, no card." };
const [desk, season] = product.plans;
export default function Page() {
  return (
    <Site wide over>
      <section className="yardpage"><div className="wrap"><h1>Fill the yard to see your price</h1><Yard free={product.trial.limits.containers} plans={product.plans.map((p) => ({ name: p.name, monthly: p.monthly, containers: p.limits.containers }))} /></div></section>
      <section className="versus"><div className="wrap">
        <h2>What you get in each</h2>
        <div className="scroll" tabIndex={0} role="region" aria-label="Plans"><table><thead><tr><th scope="col">Plan</th><th scope="col">Price</th><th scope="col">New containers</th><th scope="col">People</th><th scope="col">Files kept</th></tr></thead><tbody>
          <tr><th scope="row">Free for {product.trialDays} days</th><td>$0, no card</td><td>{product.trial.limits.containers}</td><td>{product.trial.limits.members}</td><td>{product.trial.limits.storageMb} MB</td></tr>
          <tr className="us"><th scope="row">{desk.name}</th><td>${desk.monthly} a month</td><td>{desk.limits.containers} a month</td><td>{desk.limits.members}</td><td>{desk.limits.storageMb / 1000} GB</td></tr>
          <tr><th scope="row">{season.name}</th><td>${season.monthly} a month</td><td>{season.limits.containers} a month</td><td>{season.limits.members}</td><td>{season.limits.storageMb / 1000} GB</td></tr>
        </tbody></table></div>
        <p>Every plan counts every schedule line, and has reports, hour lists, messages and links. A container counts once, in the month you add it. Load as many files for it as you like.</p>
        <p><Link className="button primary" href="/sign-up">Count a container free</Link></p>
      </div></section>
      <section className="fair"><div className="wrap">
        <h2>Before you pay us, check these</h2>
        <dl>
          <div><dt>Your carrier&apos;s own screen</dt><dd>Some carriers sell one. Evergreen lists its package with cold treatment probes at <a href="https://www.shipmentlink.com/tdb1/jsp/sr/TDB1_SmartReefer.jsp">$100 a container</a> (seen December 31, 2026). It updates by itself. Coldcount needs you to load a file, and works across carriers.</dd></div>
          <div><dt>A few containers a year</dt><dd>Use the free trial for them. A monthly plan is not worth it.</dd></div>
          <div><dt>More than 40 a month</dt><dd><Link href="/contact">Write to us</Link> with the number.</dd></div>
          <div><dt>Out of season</dt><dd>Stop the plan. Your containers stay readable, and you can download everything.</dd></div>
        </dl>
      </div></section>
    </Site>
  );
}
