import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";

export const metadata: Metadata = { title: "Shipping and Returns", alternates: { canonical: "/shipping-returns" } };
export default function Page() {
  return <ContentPage id="shipping" />;
}
