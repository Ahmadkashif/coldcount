// DRAFT. A lawyer must check this page before launch. See STATUS.md.
import type { Metadata } from "next";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Terms", description: "The terms for using Coldcount." };
export default function Page() {
  return (
    <Site text><h1>Terms</h1>
      <h2>What Coldcount is</h2><p>A tool that counts the readings you load against published cold treatment rules. It is not a treatment certificate, not a treatment facility and not part of any government. It never sends a command to a container.</p>
      <h2>What an officer decides</h2><p>Only an authorized officer can declare a treatment complete, accept a gap in the record or release the fruit. &quot;Count complete&quot; is not that decision.</p>
      <h2>What you decide</h2><p>You pick the schedule from your import permit and check that the readings were understood. Compare the result with the carrier&apos;s record and with your broker before you act on it. Rules change.</p>
      <h2>Your data</h2><p>It stays yours. Load only data you have the right to use. You can download or delete it at any time.</p>
      <h2>Paying and stopping</h2><p>Plans are paid monthly in advance. You can stop at any time, and the plan ends with the month you paid for.</p>
      <h2>Fair use</h2><p>Don&apos;t try to break in, overload the service, or change readings to mislead an officer.</p>
      <h2>Our responsibility</h2><p>This part needs our lawyer&apos;s wording before launch.</p></Site>
  );
}
