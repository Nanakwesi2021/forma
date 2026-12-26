"use client";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { searchProducts } from "@/lib/search";
import { useUi } from "@/lib/store";
import { useCatalog } from "./Catalog";
import { Listing } from "./Listing";

export function SearchResults({ names }: { names: Record<string, string> }) {
  const q = useSearchParams().get("q") ?? "";
  const catalog = useCatalog();
  const hits = useMemo(() => searchProducts([...catalog.values()], q), [catalog, q]);
  const open = useUi((s) => s.open);
  return (
    <>
      <h1 className="display-2">{q ? <>{hits.length} {hits.length === 1 ? "result" : "results"} for “{q}”</> : "Search"}</h1>
      <button className="underlined mt-4 mb-10" onClick={() => open("search")}>{q ? "Search again" : "Start a search"}</button>
      {q && <Listing products={hits} categoryNames={names} empty="Try a colour, or a type such as jeans or sneakers." />}
    </>
  );
}
