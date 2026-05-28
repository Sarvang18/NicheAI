import { Router } from "express";
import { query } from "../../config/database";
import { get } from "../../config/redis";
import { getCreatorAssistants } from "../../services/assistantService";

const router = Router();

// ── GET /api/creator/dashboard ──
router.get("/", async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    if (!creatorId) return res.status(401).json({ error: "Unauthorized" });

    // Fetch provider telemetry for last 7 days from Redis
    const dailyStats = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];

      const geminiVal = (await get(`stats:provider:gemini:${dateStr}`)) || "0";
      const groqVal = (await get(`stats:provider:groq:${dateStr}`)) || "0";

      dailyStats.push({
        date: dateStr,
        gemini: parseInt(geminiVal, 10),
        groq: parseInt(groqVal, 10),
      });
    }

    // Get totals from DB
    let totalMessages = 0;
    let assistantCount = 0;
    let totalViews = 0;

    if (process.env.DATABASE_URL) {
      const counts = await query<any>(
        `SELECT 
          COALESCE(SUM(message_count), 0) as total_messages, 
          COUNT(*) as assistant_count,
          COALESCE(SUM(view_count), 0) as total_views
        FROM assistants WHERE creator_id = $1`,
        [creatorId]
      );
      totalMessages = parseInt(counts[0]?.total_messages || "0", 10);
      assistantCount = parseInt(counts[0]?.assistant_count || "0", 10);
      totalViews = parseInt(counts[0]?.total_views || "0", 10);
    }

    // Get recent assistants
    const allAssistants = await getCreatorAssistants(creatorId);
    const recentAssistants = allAssistants.slice(0, 5).map((a) => {
      const { systemPrompt, ...rest } = a;
      return rest;
    });

    return res.json({
      dailyStats,
      totalMessages,
      assistantCount,
      totalViews,
      recentAssistants,
    });
  } catch (err) {
    console.error("Failed to fetch dashboard data:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
