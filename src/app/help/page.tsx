import type { Metadata } from "next";
import Link from "next/link";
import { count } from "@/engine/count";
import { demo } from "@/product/demo";
import { Dial } from "@/product/dial";
import { Site } from "@/product/shell";

export const metadata: Metadata = { title: "Help", description: "How to get the probe file from your carrier, what the count means, and what to do when a probe goes warm." };
const jump = [["file", "Get the probe file"], ["warm", "A probe went over the limit"], ["two", "Why there are two dates"], ["late", "The count ends after the ship docks"], ["wrong", "I loaded the wrong file"]];
const seen = demo.readings.filter((x) => x.t <= demo.loaded + 9 * 1440);
export default function Page() {
  return (
    <Site>
      <h1>Help</h1>
      <div className="beside"><div className="answers">
      <h2 id="file">How do I get the probe file?</h2>
      <p>Ask the carrier&apos;s reefer desk, or download it from the carrier&apos;s reefer page if you have a login. You can send this:</p>
      <p className="note">Please send the cold treatment probe readings for container [number], from loading until now, one row an hour, as Excel or CSV. Please include all pulp probes and say if the times are UTC and if the ice bath corrections are already applied.</p>
      <p>Want to look first? <a href="/sample-log" download>Download a made-up file</a> and load that.</p>
      <h2 id="schedule">Which schedule do I pick?</h2><p>The one on your import permit. We don&apos;t choose it, because it depends on the fruit, the country and the pest.</p>
      <h2 id="ice">What are ice bath readings?</h2><p>Before loading, each probe is held in ice water, which is 0 °C. If a probe reads 0.2, it reads 0.2 too warm from then on. Add these on the &quot;Change details&quot; page. If your file already has them taken off, tick the box when you load it.</p>
      <h2 id="warm">A probe went over the limit. Is the treatment lost?</h2><p>Not always. The count on that line begins again. A line with a warmer limit and more days may never have stopped. Open the container and look at &quot;Every line&quot;.</p>
      <h2 id="two">Why are there two dates?</h2><p>The record has a gap, a jump or a silent probe. The first date holds if an officer accepts it. The second holds if not. Get the full log from the carrier and ask before the ship docks.</p>
      <h2 id="late">The count ends after the ship docks. What can I do?</h2><p>Ask your broker or the treatment officer if the rest can be done at an approved facility. Ask early, because places fill up in season.</p>
      <h2 id="clock">The times look some hours off</h2><p>Coldcount uses the clock in the file, which is often UTC. Type the arrival time on the same clock.</p>
      <h2 id="wrong">I loaded the wrong file</h2><p>Open the container, go to &quot;Probe files&quot; and choose Remove. The count is worked out again.</p>
      <h2 id="owner">Why can&apos;t I delete this container?</h2><p>An officer decided on it, so only an owner can delete the container, its probe files or its reports. That stays so if you take the decision back. The Workspace page shows who the owners are. An owner can make a second person an owner there, for days away.</p>
      <h2 id="link">Does the link show my notes?</h2><p>No. It shows the count, the chart and the hours. You can switch it off at any time.</p>
      <p>Something else? <Link href="/contact">Write to us</Link>.</p></div>
      <aside><nav aria-label="Common questions"><ul>{jump.map(([id, t]) => <li key={id}><a href={`#${id}`}>{t}</a></li>)}</ul></nav>
        <figure><figcaption><h2>How to read the round chart</h2></figcaption><Dial readings={seen} result={count(seen, demo.schedule, demo.arrival)} schedule={demo.schedule} arrival={demo.arrival} label="Round chart of a made-up trip on day 9" />
          <ul><li>One turn is the whole trip, starting at the top and going clockwise.</li><li>The middle is cold. A line further out is a warmer probe.</li><li>Each circle is the limit of one schedule line. The red one is the line that finishes first.</li><li>On the rim, dark green is time counted, light green is time still needed and red is where the count broke.</li><li>The small ship marks the day it docks.</li></ul></figure></aside></div>
    </Site>
  );
}
