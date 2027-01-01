import type { Metadata, Viewport } from "next";
import { Archivo, Lexend } from "next/font/google";
import "./globals.css";
import LayoutClient from "@/components/layout-client";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { BRAND } from "@/lib/brand";
import { adsenseClient } from "@/lib/adsense";

const adClient = adsenseClient();

// Archivo, variable in weight and width: used for text and the logo. Lexend sets the headings.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-archivo",
});

const lexend = Lexend({ subsets: ["latin"], display: "swap", variable: "--font-lexend" });

const title = `${BRAND.name}: game mods and 3D assets for players and creators`;

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.siteUrl),
  title: { default: title, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
  applicationName: BRAND.name,

  openGraph: {
    title,
    description: BRAND.description,
    siteName: BRAND.name,
    type: "website",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title, description: BRAND.description },
  robots: { index: true, follow: true },
  // Lets Google AdSense confirm this site belongs to the account.
  ...(adClient ? { other: { "google-adsense-account": adClient } } : {}),
};

export const viewport: Viewport = {
  themeColor: "#a8142a",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full ${archivo.variable} ${lexend.variable}`}>
      <body className="min-h-full">
        <LayoutClient>{children}</LayoutClient>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
