import type { Metadata } from "next";
import { BoxForm } from "@/client/box-form";
import { fruits } from "@/engine/rules";
import { scheduleOptions } from "@/product/options";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add a container" };
export default async function Page() { await pageWorkspace(); return <><h1>Add a container</h1><BoxForm schedules={scheduleOptions} fruits={fruits} /></>; }
