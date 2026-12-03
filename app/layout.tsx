import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const instrument = localFont({
  src: [
    { path: "../assets/InstrumentSerif-Regular.ttf", weight: "400", style: "normal" },
    { path: "../assets/InstrumentSerif-Italic.ttf", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument",
  display: "swap",
});

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "RoastErr — Roast my resume",
    template: "%s · RoastErr",
  },
  description:
    "Drop your resume. Get a score out of 100, a grade you'll want to hide, and every lazy line quoted back to you. No signup. No mercy.",
  openGraph: {
    type: "website",
    siteName: "RoastErr",
    title: "RoastErr — Roast my resume",
    description:
      "A score out of 100, a grade you'll want to hide, and every lazy line quoted back to you.",
    images: [
      {
        url: "/api/og/sample-linkedin-poet?format=wide&v=2",
        width: 1200,
        height: 630,
        alt: "RoastErr report card showing a 40/100 score, grade D-, and a cited resume burn.",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "RoastErr — Roast my resume",
    description:
      "A score out of 100, a grade you'll want to hide, and every lazy line quoted back to you.",
    images: [
      {
        url: "/api/og/sample-linkedin-poet?format=wide&v=2",
        width: 1200,
        height: 630,
        alt: "RoastErr report card showing a 40/100 score, grade D-, and a cited resume burn.",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={instrument.variable}>
      <body>
        {children}
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  );
}
