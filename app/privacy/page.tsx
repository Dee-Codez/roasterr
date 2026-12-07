import type { Metadata } from "next";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { LANDING_CARD, SITE_NAME, TWITTER_HANDLE } from "@/lib/seo";

const description = "What RoastErr stores, what it doesn't, and how to delete it.";

export const metadata: Metadata = {
  title: "Privacy",
  description,
  alternates: { canonical: "/privacy" },
  openGraph: {
    type: "website",
    url: "/privacy",
    siteName: SITE_NAME,
    locale: "en_US",
    title: "Privacy · RoastErr",
    description,
    images: [LANDING_CARD],
  },
  twitter: {
    card: "summary_large_image",
    site: TWITTER_HANDLE,
    creator: TWITTER_HANDLE,
    title: "Privacy · RoastErr",
    description,
    images: [LANDING_CARD],
  },
};

export default function PrivacyPage() {
  return (
    <>
      <SiteNav />
      <main className="prose-page">
        <span className="kicker">Privacy</span>
        <h1>The short version.</h1>
        <p>
          We never store the file you upload, and we don&apos;t keep the full
          resume text. We keep the generated report — the score, the quoted
          lines, and the fixes — so your share link works. You can delete it in
          one click.
        </p>

        <h2>What we collect</h2>
        <ul>
          <li>The generated report: score, quoted lines, burns, fixes, metadata.</li>
          <li>Anonymous rate-limit state keyed to your IP address.</li>
        </ul>

        <h2>What we don&apos;t collect</h2>
        <ul>
          <li>No account, name, or email.</li>
          <li>No uploaded files — the PDF or DOCX is discarded after reading.</li>
          <li>No full resume text — only the lines the roast quotes.</li>
          <li>No third-party ad trackers.</li>
        </ul>

        <h2>Who sees it</h2>
        <p>
          The resume text is sent to Groq&apos;s API to write the roast. Email
          addresses, phone numbers and links are redacted before the text leaves
          our server.
        </p>

        <h2>Public by default</h2>
        <p>
          Every roast gets a shareable link, because the link is the product. If
          you don&apos;t want that, delete the roast from the report page — the
          page and the stored report disappear immediately.
        </p>

        <h2>What we will never do</h2>
        <p>
          We won&apos;t roast your identity. The model is instructed, and checked,
          to comment only on the writing: no age, gender, race, nationality,
          religion, disability, health, appearance, or family status.
        </p>

        <h2>Contact</h2>
        <p>Delete requests, bugs, or a genuinely good roast: hello@roasterr.app.</p>
      </main>
      <SiteFooter />
    </>
  );
}
