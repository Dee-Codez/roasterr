import type { Metadata } from "next";

/**
 * Canonical origin used to turn relative social image paths into the absolute
 * URLs X/Twitter, Facebook, LinkedIn, WhatsApp, Slack and Discord require.
 *
 * Order: explicit env → Vercel's production domain → the live custom domain.
 * There is deliberately no localhost fallback, so a missing env var on a deploy
 * can't ship cards whose images point at `http://localhost:3000`.
 */
const CANONICAL_ORIGIN = "https://roasterr.debam.in";

const isLocalOrigin = (value: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/i.test(value);

function resolveSiteUrl(): string {
  // `.env.local` sets NEXT_PUBLIC_SITE_URL to localhost for dev. A localhost
  // value must never reach canonical tags, robots.txt or the sitemap, so it is
  // treated as absent.
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const candidate =
    (configured && !isLocalOrigin(configured) ? configured : "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : CANONICAL_ORIGIN);

  try {
    return new URL(candidate).origin;
  } catch {
    return CANONICAL_ORIGIN;
  }
}

export const SITE_URL = resolveSiteUrl();
export const SITE_NAME = "RoastErr";

/** Personal handle behind the project, shown as `twitter:site` / `twitter:creator`. */
export const TWITTER_HANDLE = "@Dee_Codez";

export const SITE_TITLE = "Roast my resume — free AI resume roast | RoastErr";
export const SITE_DESCRIPTION =
  "Drop in your resume. Get a score out of 100, a letter grade, and every lazy line quoted back with the fix. Free, no signup, twenty seconds.";
export const SHARE_DESCRIPTION =
  "A score out of 100, a grade you'll want to hide, and every lazy line quoted back to you.";

/**
 * 1200×630 (1.91:1) landing-page card for the home and privacy pages.
 *
 * The filename is versioned on purpose: X caches a card by its image URL for
 * roughly a week and retired the Card Validator, so the only reliable way to
 * replace a stale card (e.g. the old report-card artwork) is to point the meta
 * tags at a new image URL. Bump the suffix whenever the artwork changes.
 */
export const LANDING_CARD = {
  url: "/og/landing-v1.jpg",
  type: "image/jpeg",
  width: 1200,
  height: 630,
  alt: "RoastErr landing page with the headline “Roast my resume” and a resume upload box.",
} as const;

/**
 * Per-report card URL. The `v` param is a cache-buster: report cards are cached
 * at the edge, and earlier builds baked the retired `roasterr.app` domain into
 * the artwork. Bump when the card design changes.
 */
const REPORT_CARD_VERSION = "2";

export function reportCardUrl(
  slug: string,
  { format = "wide", download = false }: { format?: "wide" | "square"; download?: boolean } = {},
) {
  const params = new URLSearchParams({ format });
  if (download) params.set("download", "1");
  params.set("v", REPORT_CARD_VERSION);
  return `/og/r/${slug}?${params.toString()}`;
}

export function reportCardImage(slug: string, alt: string) {
  const url = reportCardUrl(slug);
  return {
    url,
    type: "image/png",
    width: 1200,
    height: 630,
    alt,
  } as const;
}

/**
 * Google Search Console token for the URL-prefix property
 * (https://roasterr.debam.in). The token is public — it ships in the page head
 * — so it is embedded as the default and can be overridden per environment.
 */
export const GOOGLE_VERIFICATION =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ??
  "6yJOKmaW1MH6U2A2AHhb8YOqdRqDm3b7f0vqKM0Rrlw";

/** Crawlers may use the full-size card in search results and previews. */
export const SITE_ROBOTS: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};
