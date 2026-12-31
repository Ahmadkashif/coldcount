import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { BoxForm } from "@/client/box-form";
import { fruits } from "@/engine/rules";
import type { BoxRow } from "@/product/book";
import { askOwner, canDelete } from "@/product/finished";
import { scheduleOptions } from "@/product/options";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Change a container" };
export default async function Page({ params }: PageProps<"/app/c/[id]/edit">) {
  const ws = await pageWorkspace(), b = ws.data.find<BoxRow>("box", (await params).id);
  if (!b) notFound();
  return (
    <><p><Link href={`/app/c/${b.id}`}>Back to {b.number}</Link></p><h1>Change {b.number}</h1><BoxForm schedules={scheduleOptions} fruits={fruits} box={{ ...b, ice: JSON.parse(b.ice) }} />
      <section aria-labelledby="del"><h2 id="del">Delete</h2>{canDelete(ws, b)
        ? <><p>This also deletes its probe files, reports and link.</p><div className="danger"><Do path={`/api/boxes/${b.id}`} method="DELETE" confirm={`Delete ${b.number} with its probe files, reports and link?`} then="/app">Delete container</Do></div></>
        : <p>This container has had an officer&apos;s decision. {askOwner(ws)}</p>}</section></>
  );
}
