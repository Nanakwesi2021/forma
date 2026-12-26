import type { Metadata } from "next";
import { Confirmation } from "@/components/Confirmation";
export const metadata: Metadata = { title: "Order Confirmed", robots: { index: false } };
export default function Page() { return <Confirmation />; }
