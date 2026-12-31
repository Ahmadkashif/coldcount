import { demo } from "@/product/demo";
import { csvOf } from "@/product/seed";
import { download } from "@/server/api";
export const dynamic = "force-dynamic";
export const GET = () => download(csvOf(demo.readings.filter((r) => r.t <= demo.loaded + 9 * 1440)), "made-up-probe-file.csv", "text/csv; charset=utf-8");
