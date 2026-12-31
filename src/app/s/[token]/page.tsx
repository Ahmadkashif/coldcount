import type { Metadata } from "next";
import { type BoxRow, openBox } from "@/product/book";
import { SiteHead } from "@/product/shell";
import { CountView, spaced } from "@/product/view";
import { when } from "@/engine/words";
import { pageShare } from "@/server/page";
import { scoped } from "@/server/scoped";

export const metadata: Metadata = { title: "A container shared with you", robots: "noindex" };
/** What an importer or broker sees. No notes, no files, no names of people. */
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { row: b, workspaceName, workspaceId } = await pageShare<BoxRow>("box", (await params).token), o = openBox(scoped(workspaceId), b);
  return (
    <><a className="skip" href="#main">Skip to content</a><SiteHead quiet over /><main id="main" tabIndex={-1}><div className="wrap app">
      <div><p>Shared by {workspaceName}</p><h1>{spaced(b.number)}</h1><p>{b.fruit} from {b.origin}{b.vessel && `, on ${b.vessel}`}{b.port && ` to ${b.port}`}{o.arrival !== null && `, docks ${when(o.arrival)}`}</p></div>
      <CountView o={o} shared />
      <p className="note">Coldcount counts readings against published rules. This is not a treatment certificate.</p>
    </div></main></>
  );
}
