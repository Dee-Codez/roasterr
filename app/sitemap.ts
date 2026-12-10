import type { MetadataRoute } from "next";
import { getSeedReports } from "@/lib/seed";
import { SITE_URL } from "@/lib/seo";

const site = SITE_URL;

export default function sitemap(): MetadataRoute.Sitemap {
  const reports = getSeedReports();

  return [
    { url: site, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${site}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    ...reports.map((r) => ({
      url: `${site}/r/${r.slug}`,
      lastModified: new Date(r.createdAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
