import type { Metadata } from "next";
import type { ReactNode } from "react";
import { product } from "@config";
import { env } from "@/server/env";
import "./globals.css";

const description = "Coldcount reads the probe file from your reefer, counts the cold treatment days on every line of the schedule, and tells you if the count will finish before the ship docks.";
export const generateMetadata = (): Metadata => ({
  metadataBase: new URL(env.appUrl), title: { default: `${product.name}: cold treatment days, counted before arrival`, template: `%s | ${product.name}` }, description,
  openGraph: { type: "website", siteName: product.name, images: [{ url: "/share.png", width: 1200, height: 630, alt: "Coldcount: a reefer of mandarins and its round temperature chart" }] }, twitter: { card: "summary_large_image" },
});
export const viewport = { themeColor: "#3b1d5e" };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><head><link rel="preload" href="/fonts/commissioner.woff2" as="font" type="font/woff2" crossOrigin="" /></head><body>{children}</body></html>;
}
