import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";

export const metadata: Metadata = { title: "About", alternates: { canonical: "/about" } };
export default function Page() {
  return <ContentPage id="about" image />;
}
