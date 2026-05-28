import { MetadataRoute } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/browse`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
  ];

  // Fetch published assistants for dynamic routes
  try {
    const res = await fetch(`${API_URL}/api/assistants?limit=100`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      const assistantRoutes: MetadataRoute.Sitemap = (data.assistants || []).map((a: any) => ({
        url: `${BASE_URL}/assistant/${a.slug}`,
        lastModified: new Date(a.updatedAt || a.updated_at || new Date()),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      }));
      return [...staticRoutes, ...assistantRoutes];
    }
  } catch (err) {
    console.error("Failed to fetch assistants for sitemap:", err);
  }

  return staticRoutes;
}
