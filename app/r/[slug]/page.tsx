import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { ReportView } from "@/components/report-view";
import { isSeedSlug } from "@/lib/seed";
import { reportCardImage, SITE_NAME, TWITTER_HANDLE } from "@/lib/seo";
import { getReport } from "@/lib/store";
import { percentileLabel } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const report = await getReport(slug);

  if (!report) {
    return { title: "Roast not found" };
  }

  const title = `${report.score}/100 — ${report.headline}`;
  const description = `${report.verdict} Grade: ${report.grade}. ${percentileLabel(report.score, report.percentile)}.`;
  const imageAlt = `RoastErr report card: ${report.score}/100, grade ${report.grade}. ${report.verdict}`;
  const path = `/r/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    ...(!isSeedSlug(slug) ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "article",
      url: path,
      siteName: SITE_NAME,
      locale: "en_US",
      title,
      description,
      images: [reportCardImage(slug, imageAlt)],
    },
    twitter: {
      card: "summary_large_image",
      site: TWITTER_HANDLE,
      creator: TWITTER_HANDLE,
      title,
      description,
      images: [reportCardImage(slug, imageAlt)],
    },
  };
}

export default async function RoastPage({ params }: Props) {
  const { slug } = await params;
  const report = await getReport(slug);

  if (!report) notFound();

  return (
    <>
      <SiteNav ctaLabel="Roast another" ctaHref="/#roast" />
      <main className="report-shell">
        <ReportView report={report} />
      </main>
      <SiteFooter />
    </>
  );
}
