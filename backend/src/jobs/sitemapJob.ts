import cron from "node-cron";
import { writeSitemapToS3 } from "../services/sitemapService";

/**
 * Regenerates and uploads the sitemap to S3 every hour.
 */
export function startSitemapJob(): void {
  // Run every hour at minute 0
  cron.schedule("0 * * * *", async () => {
    console.log("[CRON] Regenerating sitemap...");
    try {
      await writeSitemapToS3();
      console.log("[CRON] Sitemap regenerated successfully.");
    } catch (err) {
      console.error("[CRON] Sitemap regeneration failed:", err);
    }
  });

  console.log("Sitemap cron job scheduled (every hour).");
}
