import type { Metadata } from "next";
import { PortfolioHome } from "@/components/PortfolioHome";
import { howIWorkFallback } from "@/lib/howIWorkFallback";

export const metadata: Metadata = {
  title: "Downloads",
  description:
    "Free audio plugins by Reggie Sackey-Addo — Euphonia (real-time harmony) and Thumper (kick drum enhancer). Download VST3 and AU builds for macOS and Windows.",
  alternates: { canonical: "/downloads" },
  openGraph: {
    title: "Downloads — Reggie Sackey-Addo",
    description:
      "Free audio plugins by Reggie Sackey-Addo — Euphonia (real-time harmony) and Thumper (kick drum enhancer).",
    url: "/downloads",
  },
};

export const dynamic = "force-dynamic";

export default function DownloadsPage() {
  return <PortfolioHome initialView="downloads" initialProfile={howIWorkFallback} />;
}
