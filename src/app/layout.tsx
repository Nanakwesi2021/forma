import type { Metadata, Viewport } from "next";
import { CatalogProvider } from "@/components/Catalog";
import { Header } from "@/components/Header";
import { getBanner, getProducts } from "@/server/catalog";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "FORMA® | Shop the Look", template: "%s | FORMA®" },
  description: "Six styled looks from FORMA, Accra. Shop the clothing, footwear and eyewear piece by piece or as a complete outfit.",
  openGraph: { siteName: "FORMA", type: "website", locale: "en_GH", images: [{ url: "/images/campaign/halo.webp", width: 1774, height: 887, alt: "Halo Wrap sunglasses by FORMA" }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [products, banner] = await Promise.all([getProducts(), getBanner()]);
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <CatalogProvider products={products}>
          <Header banner={banner} />
          {children}
        </CatalogProvider>
      </body>
    </html>
  );
}
