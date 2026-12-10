import type { MetadataRoute } from "next";
import { MODES, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    ...MODES.map((m) => ({ url: `${SITE_URL}/${m.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
