import type { Metadata } from "next";
import { TrackForm } from "@/components/TrackForm";
export const metadata: Metadata = { title: "Track an Order", alternates: { canonical: "/track-order" } };
export default function Page() { return <div className="wrap pt-[clamp(34px,8vh,96px)] min-h-[60vh]"><h1 className="display mb-10">Track an Order</h1><TrackForm /></div>; }
