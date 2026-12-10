import type { Metadata } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import {
  GOOGLE_VERIFICATION,
  LANDING_CARD,
  SHARE_DESCRIPTION,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_ROBOTS,
  SITE_TITLE,
  SITE_URL,
  TWITTER_HANDLE,
} from "@/lib/seo";
import { SiteJsonLd } from "@/components/structured-data";
import "./globals.css";

const instrument = localFont({
  src: [
    { path: "../assets/InstrumentSerif-Regular.ttf", weight: "400", style: "normal" },
    { path: "../assets/InstrumentSerif-Italic.ttf", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: SITE_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  robots: SITE_ROBOTS,
  verification: GOOGLE_VERIFICATION ? { google: GOOGLE_VERIFICATION } : undefined,
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    locale: "en_US",
    title: SITE_TITLE,
    description: SHARE_DESCRIPTION,
    images: [LANDING_CARD],
  },
  twitter: {
    card: "summary_large_image",
    site: TWITTER_HANDLE,
    creator: TWITTER_HANDLE,
    title: SITE_TITLE,
    description: SHARE_DESCRIPTION,
    images: [LANDING_CARD],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={instrument.variable}>
      <body>
        <SiteJsonLd />
        {children}
        <div className="grain" aria-hidden="true" />
        <Analytics />
      </body>
    </html>
  );
}
