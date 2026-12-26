import type { Metadata } from "next";
import { BagView } from "@/components/BagView";
import { getZones } from "@/server/catalog";
export const metadata: Metadata = { title: "Shopping Bag", robots: { index: false } };
export default async function Page() { return <BagView zones={await getZones()} />; }
