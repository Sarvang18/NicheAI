import { query } from "../config/database";
import { uploadToS3, isS3Configured } from "../config/s3";

let cachedSitemapXml: string | null = null;

/**
 * Generates a sitemap XML string from all published assistants.
 */
export async function generateSitemap(): Promise<string> {
  const baseUrl = process.env.APP_PUBLIC_URL || "http://localhost:3000";

  const staticUrls = [
    { loc: baseUrl, priority: "1.0", changefreq: "daily" },
    { loc: `${baseUrl}/browse`, priority: "0.9", changefreq: "daily" },
  ];

  let assistantUrls: { loc: string; lastmod: string; priority: string; changefreq: string }[] = [];

  if (process.env.DATABASE_URL) {
    try {
      const rows = await query<{ slug: string; updated_at: string }>(
        "SELECT slug, updated_at FROM assistants WHERE is_published = true ORDER BY message_count DESC"
      );
      assistantUrls = rows.map((r) => ({
        loc: `${baseUrl}/assistant/${r.slug}`,
        lastmod: new Date(r.updated_at).toISOString().split("T")[0],
        priority: "0.8",
        changefreq: "weekly",
      }));
    } catch (err) {
      console.error("Failed to fetch assistants for sitemap:", err);
    }
  }

  const urls = [
    ...staticUrls.map(
      (u) =>
        `  <url>\n    <loc>${u.loc}</loc>\n    <priority>${u.priority}</priority>\n    <changefreq>${u.changefreq}</changefreq>\n  </url>`
    ),
    ...assistantUrls.map(
      (u) =>
        `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <priority>${u.priority}</priority>\n    <changefreq>${u.changefreq}</changefreq>\n  </url>`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

  cachedSitemapXml = xml;
  return xml;
}

/**
 * Writes generated sitemap to S3 for CDN serving.
 */
export async function writeSitemapToS3(): Promise<void> {
  if (!isS3Configured()) return;

  const xml = await generateSitemap();
  try {
    await uploadToS3("sitemap.xml", Buffer.from(xml, "utf-8"), "application/xml");
    console.log("Sitemap uploaded to S3 successfully.");
  } catch (err) {
    console.error("Failed to upload sitemap to S3:", err);
  }
}

/**
 * Returns the cached sitemap XML, or generates a fresh one.
 */
export async function getSitemapXML(): Promise<string> {
  if (cachedSitemapXml) return cachedSitemapXml;
  return generateSitemap();
}

export default {
  generateSitemap,
  writeSitemapToS3,
  getSitemapXML,
};
