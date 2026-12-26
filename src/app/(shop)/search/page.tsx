import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults } from "@/components/SearchResults";
import { getCategories } from "@/server/catalog";
export const metadata: Metadata = { title: "Search", robots: { index: false } };
export default async function Page() {
  const names = Object.fromEntries((await getCategories()).map((c) => [c.id, c.name]));
  return <div className="wrap pt-[clamp(34px,7vh,84px)] min-h-[60vh]"><Suspense><SearchResults names={names} /></Suspense></div>;
}
