import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import type { LogRow, PaperRow } from "@/product/book";
import { Do, UploadForm } from "@/client/account-forms";
import { listFiles } from "@/server/files";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Files" };

export default async function Page() {
  const ws = await pageWorkspace();
  const files = listFiles(ws.id);
  // A probe file or report is removed on its container's page, so that nothing there points at a missing file.
  const used = new Map([...ws.data.list<LogRow>("log", { limit: 1e6 }), ...ws.data.list<PaperRow>("paper", { limit: 1e6 })].map((x) => [x.file_id, x.box_id]));
  return (
    <>
      <h1>Files</h1><p>Every probe file and report is kept here. You can add permits, ice bath sheets and letters too.</p>
      <UploadForm accept={product.uploads.types.join(",")} />
      {files.length === 0 && <p>No files yet. Files can be up to {product.uploads.maxMb} MB.</p>}
      <ul className="plainlist">{files.map((f) => <li key={f.id}><a href={`/api/files/${f.id}`}>{f.name}</a>{used.has(f.id) ? <Link href={`/app/c/${used.get(f.id)}`}>Open container<span className="vh"> for {f.name}</span></Link> : <span className="link"><Do path={`/api/files/${f.id}`} method="DELETE" confirm={`Delete ${f.name}?`}>Delete</Do></span>}</li>)}</ul>
    </>
  );
}
