import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";

export const metadata: Metadata = { title: "FAQ", alternates: { canonical: "/faq" } };
export default function Page() {
  return <ContentPage id="faq" folds />;
}
