import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { ReportView } from "@/components/report-view";
import { getReport } from "@/lib/store";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const report = await getReport(slug);

  if (!report) {
    return { title: "Roast not found" };
  }

  const title = `${report.score}/100 — ${report.headline}`;
  const description = `${report.verdict} Grade: ${report.grade}. Worse than ${report.percentile}% of resumes.`;
  const image = `/api/og/${slug}?format=wide`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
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
