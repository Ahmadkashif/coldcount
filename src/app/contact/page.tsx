import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/client/contact-form";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Contact", description: "Write to Coldcount with a question, or tell us about a count that looks wrong." };
export default function Page() {
  return (
    <Site><h1>Write to us</h1>
      <div className="beside even"><div className="stack"><p className="lead">Ask us anything about a count, a schedule or a file that won&apos;t load.</p><ContactForm /></div>
        <aside className="note"><h2>If a count looks wrong</h2><p>We want to know that most. Please send:</p>
          <ol><li>The schedule, such as T107-a.</li><li>The line: how cold, for how many days.</li><li>The hour where you think the count is off.</li><li>What you expected, and how you or the carrier worked it out.</li><li>The clock in the file: UTC or local.</li></ol>
          <p>Leave out the container number and names. We will ask if we need the file.</p><p>In a hurry before the ship docks? Call your broker or the treatment officer first. <Link href="/help">Help</Link> covers the common questions.</p></aside></div>
    </Site>
  );
}
