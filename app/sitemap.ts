import type { MetadataRoute } from "next";
import { getSeedReports } from "@/lib/seed";
import { listRecentReports } from "@/lib/store";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const recent = await listRecentReports(50);
  const seen = new Set<string>();

  const reports = [...getSeedReports(), ...recent].filter((r) => {
    if (seen.has(r.slug)) return false;
    seen.add(r.slug);
    return true;
  });

  return [
    { url: site, changeFrequency: "daily", priority: 1 },
    { url: `${site}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    ...reports.map((r) => ({
      url: `${site}/r/${r.slug}`,
      lastModified: new Date(r.createdAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
