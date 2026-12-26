import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";

export const metadata: Metadata = { title: "Terms and Conditions", alternates: { canonical: "/terms" } };
export default function Page() {
  return <ContentPage id="terms" />;
}
