import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LoadLog } from "@/client/load";
import type { BoxRow } from "@/product/book";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Load a probe file" };
export default async function Page({ params }: PageProps<"/app/c/[id]/load">) {
  const ws = await pageWorkspace(), b = ws.data.find<BoxRow>("box", (await params).id);
  if (!b) notFound();
  return (
    <><p><Link href={`/app/c/${b.id}`}>Back to {b.number}</Link></p><h1>Load a probe file for {b.number}</h1>
      <p className="lead">Use the log the carrier or the logger gives you. Files may overlap: an hour in two files is counted once. Nothing is saved until you say so.</p>
      <LoadLog box={b.id} ice={JSON.parse(b.ice).some((v: number | null) => v !== null)} /><p>No file at hand? <a href="/sample-log" download>Download a made-up one</a></p></>
  );
}
