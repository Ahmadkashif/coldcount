"use client";
import { Field, Form } from "./form";
import { send } from "./send";

type Option = { id: string; text: string };
export type BoxValues = { id: string; number: string; fruit: string; origin: string; vessel: string; port: string; arrive: string | null; schedule: string; note: string; ice: (number | null)[] };
const elsewhere = ["Japan", "China", "South Korea", "European Union", "Another country"];

export function BoxForm({ schedules, fruits, box }: { schedules: Option[]; fruits: string[]; box?: BoxValues }) {
  return (
    <Form button={box ? "Save changes" : "Add container"} className="wide" action={async (v) => {
      const { ice1, ice2, ice3, ...rest } = v;
      const ice = [ice1, ice2, ice3].map((x) => (x?.trim() ? Number(x.replace(",", ".")) : null));
      if (ice.some((x) => x !== null && Number.isNaN(x))) throw new Error("Ice bath readings must be numbers, such as 0.1");
      if (box) { await send(`/api/boxes/${box.id}`, { ...rest, ice }, "PATCH"); window.location.assign(`/app/c/${box.id}`); }
      else { const out = await send<{ box: { id: string } }>("/api/boxes", rest); window.location.assign(`/app/c/${out.box.id}/load`); }
    }}>
      <div className="grid2">
        <Field label="Container number" name="number" defaultValue={box?.number} hint="Four letters and seven digits, as on the door." maxLength={16} autoCapitalize="characters" />
        {!box && <p data-part="field"><label htmlFor="b-to">Going to</label><select id="b-to" name="destination" defaultValue="US"><option value="US">United States</option>{elsewhere.map((c) => <option key={c}>{c}</option>)}</select><small>We know the U.S. rules only.</small></p>}
        <p data-part="field"><label htmlFor="b-fruit">Fruit</label><select id="b-fruit" name="fruit" required defaultValue={box?.fruit ?? ""}><option value="" disabled>Pick the fruit</option>{fruits.map((f) => <option key={f}>{f}</option>)}</select></p>
        <Field label="Grown in" name="origin" defaultValue={box?.origin} hint="The country, such as Peru." maxLength={60} />
        <Field label="Ship docks" name="arrive" type="datetime-local" required={false} defaultValue={box?.arrive ?? ""} hint="On the same clock as the probe file, often UTC." />
        <Field label="Ship" name="vessel" required={false} defaultValue={box?.vessel} maxLength={100} />
        <Field label="Port of arrival" name="port" required={false} defaultValue={box?.port} maxLength={100} />
      </div>
      <p data-part="field"><label htmlFor="b-sch">Schedule on the import permit</label><select id="b-sch" name="schedule" required defaultValue={box?.schedule ?? ""}><option value="" disabled>Pick the schedule</option>{schedules.map((s) => <option key={s.id} value={s.id}>{s.text}</option>)}</select><small>The permit names it. We don&apos;t choose it for you.</small></p>
      {box && <fieldset><legend>What each probe read in ice water, °C</legend><small>From the check before loading. A probe that read 0.2 in ice water reads 0.2 too warm. Leave empty if you don&apos;t have it.</small><div className="grid2">{[1, 2, 3].map((n) => <Field key={n} label={`Probe ${n}`} name={`ice${n}`} inputMode="decimal" required={false} defaultValue={box.ice[n - 1] ?? ""} />)}</div></fieldset>}
      <p data-part="field"><label htmlFor="b-note">Note</label><textarea id="b-note" name="note" rows={3} maxLength={2000} defaultValue={box?.note} /></p>
    </Form>
  );
}

export function DecisionForm({ id, now }: { id: string; now: { decision: string; decision_by: string; decision_on: string | null; decision_note: string } }) {
  return (
    <Form button="Save the decision" action={async (v) => { await send(`/api/boxes/${id}`, v, "PATCH"); window.location.reload(); }}>
      <p data-part="field"><label htmlFor="d-what">What the officer decided</label><select id="d-what" name="decision" defaultValue={now.decision}><option value="none">Nothing yet</option><option value="accepted">Accepted the treatment</option><option value="rejected">Did not accept it</option></select></p>
      <div className="grid2"><Field label="Officer or office" name="decision_by" required={false} defaultValue={now.decision_by} maxLength={100} /><Field label="Day" name="decision_on" type="date" required={false} defaultValue={now.decision_on ?? ""} /></div>
      <Field label="What they said" name="decision_note" required={false} defaultValue={now.decision_note} maxLength={1000} />
    </Form>
  );
}
