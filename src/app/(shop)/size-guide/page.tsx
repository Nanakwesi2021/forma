import type { Metadata } from "next";
import { SizeGuide } from "@/components/SizeGuide";
export const metadata: Metadata = { title: "Size Guide", description: "Find your FORMA size from one measurement.", alternates: { canonical: "/size-guide" } };
export default function Page() {
  return <div className="wrap pt-[clamp(34px,8vh,96px)] grid lg:grid-cols-[1fr_1.1fr] gap-12"><div><h1 className="display">Size Guide</h1><p className="mt-6 text-lg text-muted max-w-[36ch] leading-normal">Enter one measurement and we will suggest a size.</p></div><SizeGuide /></div>;
}
