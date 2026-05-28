import { Router } from "express";
import { getAssistantAnalytics } from "../../services/analyticsService";
import { getCreatorAssistantBySlug } from "../../services/assistantService";

const router = Router();

// ── GET /api/creator/analytics/:slug — Per-assistant analytics ──
router.get("/:slug", async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    if (!creatorId) return res.status(401).json({ error: "Unauthorized" });

    const days = parseInt(String(req.query.days || "7"), 10);

    // Verify ownership
    const assistant = await getCreatorAssistantBySlug(req.params.slug, creatorId);
    if (!assistant) {
      return res.status(404).json({ error: "Assistant not found or not owned by you" });
    }

    const analytics = await getAssistantAnalytics(assistant.id, days);

    return res.json({
      slug: req.params.slug,
      assistantId: assistant.id,
      days,
      data: analytics,
      summary: {
        totalMessages: analytics.reduce((sum, a) => sum + a.messageCount, 0),
        avgResponseTime: analytics.length > 0
          ? Math.round(analytics.reduce((sum, a) => sum + a.avgResponseTimeMs, 0) / analytics.length)
          : 0,
      },
    });
  } catch (err) {
    console.error("Failed to fetch analytics:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
