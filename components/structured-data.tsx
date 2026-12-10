import {
  LANDING_CARD,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/seo";

const PERSON_ID = `${SITE_URL}/#person`;
const SITE_ID = `${SITE_URL}/#website`;
const APP_ID = `${SITE_URL}/#app`;

/**
 * Renders one JSON-LD block. `<` is escaped so a stray tag in a string can't
 * break out of the script element.
 */
function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export function SiteJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Person",
            "@id": PERSON_ID,
            name: "Debam Pati",
            alternateName: "DeeCodez",
            url: "https://x.com/Dee_Codez",
            sameAs: ["https://x.com/Dee_Codez", "https://github.com/Dee-Codez"],
          },
          {
            "@type": "WebSite",
            "@id": SITE_ID,
            url: SITE_URL,
            name: SITE_NAME,
            description: SITE_DESCRIPTION,
            inLanguage: "en",
            publisher: { "@id": PERSON_ID },
          },
          {
            "@type": "WebApplication",
            "@id": APP_ID,
            name: SITE_NAME,
            url: SITE_URL,
            description: SITE_DESCRIPTION,
            applicationCategory: "BusinessApplication",
            applicationSubCategory: "Resume review",
            operatingSystem: "Any",
            browserRequirements: "Requires JavaScript",
            isAccessibleForFree: true,
            inLanguage: "en",
            creator: { "@id": PERSON_ID },
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "USD",
              availability: "https://schema.org/InStock",
            },
            featureList: [
              "Resume score out of 100",
              "Letter grade and verdict",
              "Every weak line quoted back with a one-line burn",
              "The fix for each flagged line",
              "Six-second recruiter scan",
              "Shareable report card",
            ],
            screenshot: `${SITE_URL}${LANDING_CARD.url}`,
          },
        ],
      }}
    />
  );
}

/**
 * Home-page-only schema. The answers mirror the visible FAQ copy word for word,
 * because Google requires the markup to match what a visitor can read.
 */
export function HomeJsonLd() {
  const faq = [
    {
      q: "Is this actually AI?",
      a: "The score is a deterministic rubric — same resume, same number. The prose is written by Groq, then every quote is checked against your actual text. If a line can't be verified, it doesn't ship.",
    },
    {
      q: "Do you store my resume?",
      a: "We never store the file, and we don't keep the full resume text. We keep the generated report — score, quoted lines, fixes — so your share link works, and you can delete the whole roast in one click from the report page. No account required.",
    },
    {
      q: "Is it free?",
      a: "Yes. Six roasts per ten minutes, no signup. That's enough for you and a friend who needs to hear it.",
    },
    {
      q: "Is it mean?",
      a: "It's mean about your writing, never about you. No comments on age, gender, race, nationality, religion, disability, or appearance. Ever.",
    },
    {
      q: "What if I get a good score?",
      a: "Then post it. Someone has to balance out the timeline.",
    },
  ];

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        url: `${SITE_URL}/`,
        name: SITE_TITLE,
        mainEntity: faq.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      }}
    />
  );
}
