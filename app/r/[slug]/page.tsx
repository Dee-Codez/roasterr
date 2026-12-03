import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { ReportView } from "@/components/report-view";
import { isSeedSlug } from "@/lib/seed";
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
  const image = `/og/r/${slug}?format=wide`;
  const imageAlt = `RoastErr report card: ${report.score}/100, grade ${report.grade}. ${report.verdict}`;

  return {
    title,
    description,
    ...(!isSeedSlug(slug) ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title,
      description,
      type: "article",
      images: [{ url: image, width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: imageAlt }],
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
