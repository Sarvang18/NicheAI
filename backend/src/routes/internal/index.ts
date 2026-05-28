import { Router } from "express";
import { generateSitemap, writeSitemapToS3, getSitemapXML } from "../../services/sitemapService";
import { rollupDailyStats } from "../../services/analyticsService";
import { cleanExpiredReservations } from "../../services/slugService";

const router = Router();

// Internal routes are protected by a secret key
function verifyInternalSecret(req: any, res: any, next: any) {
  const secret = req.headers["x-internal-secret"] || req.query.secret;
  const expected = process.env.INTERNAL_JOB_SECRET;

  if (!expected || secret !== expected) {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

// ── POST /api/internal/sitemap/regenerate ──
router.post("/sitemap/regenerate", verifyInternalSecret, async (req, res) => {
  try {
    await writeSitemapToS3();
    return res.json({ success: true, message: "Sitemap regenerated" });
  } catch (err) {
    console.error("Sitemap regeneration failed:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/internal/sitemap/preview ──
router.get("/sitemap/preview", verifyInternalSecret, async (req, res) => {
  try {
    const xml = await getSitemapXML();
    res.setHeader("Content-Type", "application/xml");
    return res.send(xml);
  } catch (err) {
    console.error("Sitemap preview failed:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /api/internal/stats/rollup ──
router.post("/stats/rollup", verifyInternalSecret, async (req, res) => {
  try {
    await rollupDailyStats();
    await cleanExpiredReservations();
    return res.json({ success: true, message: "Stats rollup completed" });
  } catch (err) {
    console.error("Stats rollup failed:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
