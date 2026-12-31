"use client";
import { useState } from "react";

/** A message the person can change, copy, and send from their own mail. We send nothing. */
export function Message({ subject, text }: { subject: string; text: string }) {
  const [body, setBody] = useState(text), [say, setSay] = useState("");
  const copy = async () => { try { await navigator.clipboard.writeText(body); setSay("Copied."); } catch { setSay("Select the text and copy it."); } };
  return (
    <div className="stack" style={{ width: "100%", maxWidth: "46rem" }}>
      <p data-part="field"><label htmlFor="msg">{subject}</label><textarea id="msg" rows={13} value={body} onChange={(e) => { setBody(e.target.value); setSay(""); }} /></p>
      <div className="row"><button type="button" onClick={copy}>Copy the message</button><a href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}>Open in your mail program</a><span role="status">{say}</span></div>
    </div>
  );
}
