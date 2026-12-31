import type { Metadata } from "next";
import Link from "next/link";
import type { PaperRow } from "@/product/book";
import { spaced } from "@/product/view";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Reports" };
export default async function Page() {
  const ws = await pageWorkspace(), papers = ws.data.list<PaperRow>("paper", { desc: true });
  return (
    <><h1>Reports</h1><p>Each report stays as it was on the day it was made.</p>
      {!papers.length && <p>No reports yet. Open a container with readings and choose &quot;Make a report&quot;.</p>}
      <ul className="plainlist">{papers.map((p) => <li key={p.id}><span><b>{spaced(p.number)}</b><br />{p.headline}<br /><small>Made {p.created_at.slice(0, 10)} by {p.by_name}</small></span><a className="button" href={`/api/files/${p.file_id}`}>Download PDF<span className="vh"> for {p.number}, {p.created_at.slice(0, 16)}</span></a><Link href={`/app/c/${p.box_id}`}>Open container<span className="vh"> {p.number}, {p.created_at.slice(0, 16)}</span></Link></li>)}</ul></>
  );
}
