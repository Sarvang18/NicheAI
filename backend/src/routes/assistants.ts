import { Router } from "express";
import { query } from "../config/database";
import {
  getAllAssistants,
  getAssistantsByCategory,
  getAssistantBySlug,
  getSimilarAssistants,
  getDistinctCategories,
  getFeaturedAssistants,
  getTrendingAssistants,
  getNewestAssistants,
  incrementViewCount,
} from "../services/assistantService";
import { checkSlugAvailable } from "../services/slugService";
import { PublicAssistant } from "../types";

const router = Router();

// ── GET /api/assistants ──
router.get("/", async (req, res) => {
  try {
    const search = req.query.search ? String(req.query.search).trim() : "";
    const category = req.query.category ? String(req.query.category).trim() : "";
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 20;
    const offset = req.query.offset ? parseInt(String(req.query.offset), 10) : 0;
    const sort = req.query.sort ? String(req.query.sort) : "popular";

    let assistants: PublicAssistant[] = [];
    let total = 0;

    // 1. Fetch distinct categories (with fallback)
    const categories = await getDistinctCategories();

    // 2. Fetch assistants based on search/category params
    if (search && process.env.DATABASE_URL) {
      // Dynamic search: Query DB directly using parameterized ILIKE filter
      try {
        let sql = "SELECT * FROM assistants WHERE is_published = true";
        const params: any[] = [];

        if (category) {
          params.push(category);
          sql += ` AND category = $${params.length}`;
        }

        params.push(`%${search}%`);
        sql += ` AND (name ILIKE $${params.length} OR description ILIKE $${params.length})`;

        // Get total count for search query
        const countResult = await query<any>(
          `SELECT COUNT(*) as count FROM (${sql}) search_count`,
          params
        );
        total = parseInt(countResult[0]?.count || "0", 10);

        // Add ordering and pagination
        const orderBy = sort === "newest" 
          ? "COALESCE(published_at, created_at) DESC" 
          : "message_count DESC, name ASC";
        params.push(limit, offset);
        sql += ` ORDER BY ${orderBy} LIMIT $${params.length - 1} OFFSET $${params.length}`;

        const rows = await query<any>(sql, params);
        assistants = rows.map((r) => ({
          id: r.id,
          slug: r.slug,
          name: r.name,
          description: r.description,
          category: r.category,
          avatar: r.avatar,
          redirectClaude: r.redirect_claude || undefined,
          redirectChatgpt: r.redirect_chatgpt || undefined,
          redirectGemini: r.redirect_gemini || undefined,
          model: r.model,
          isPublished: r.is_published,
          creatorId: r.creator_id || undefined,
          messageCount: r.message_count || 0,
          viewCount: r.view_count || 0,
          createdAt: new Date(r.created_at),
          updatedAt: new Date(r.updated_at),
        }));
      } catch (dbErr) {
        console.error("DB search failed, falling back to in-memory search:", dbErr);
        // Fallback: client-side filter on getAllAssistants
        const allList = category
          ? await getAssistantsByCategory(category)
          : await getAllAssistants();
        const searchLower = search.toLowerCase();
        assistants = allList.filter(
          (a) =>
            a.name.toLowerCase().includes(searchLower) ||
            a.description.toLowerCase().includes(searchLower)
        );
        total = assistants.length;
        assistants = assistants.slice(offset, offset + limit);
      }
    } else if (search) {
      // No DATABASE_URL: do in-memory search on hardcoded assistants
      const allList = category
        ? await getAssistantsByCategory(category)
        : await getAllAssistants();
      const searchLower = search.toLowerCase();
      assistants = allList.filter(
        (a) =>
          a.name.toLowerCase().includes(searchLower) ||
          a.description.toLowerCase().includes(searchLower)
      );
      total = assistants.length;
      assistants = assistants.slice(offset, offset + limit);
    } else {
      // List all or category list (utilizes assistantService cache mapping)
      const allList = category
        ? await getAssistantsByCategory(category)
        : await getAllAssistants();

      total = allList.length;
      assistants = allList.slice(offset, offset + limit);
    }

    return res.json({
      assistants,
      total,
      categories,
      hasMore: offset + limit < total,
    });
  } catch (err) {
    console.error("Error in GET /api/assistants:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/assistants/categories ──
router.get("/categories", async (req, res) => {
  try {
    const categories = await getDistinctCategories();
    return res.json({ categories });
  } catch (err) {
    console.error("Error in GET /api/assistants/categories:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/assistants/featured ──
router.get("/featured", async (req, res) => {
  try {
    const assistants = await getFeaturedAssistants();
    return res.json({ assistants });
  } catch (err) {
    console.error("Error in GET /api/assistants/featured:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/assistants/trending ──
router.get("/trending", async (req, res) => {
  try {
    const assistants = await getTrendingAssistants();
    return res.json({ assistants });
  } catch (err) {
    console.error("Error in GET /api/assistants/trending:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/assistants/new ──
router.get("/new", async (req, res) => {
  try {
    const assistants = await getNewestAssistants();
    return res.json({ assistants });
  } catch (err) {
    console.error("Error in GET /api/assistants/new:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/assistants/check-slug/:slug ──
router.get("/check-slug/:slug", async (req, res) => {
  try {
    const result = await checkSlugAvailable(req.params.slug);
    return res.json(result);
  } catch (err) {
    console.error("Slug check failed:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/assistants/:slug ──
router.get("/:slug", async (req, res) => {
  try {
    const slug = req.params.slug;
    const assistant = await getAssistantBySlug(slug);

    if (!assistant) {
      return res.status(404).json({ error: "Assistant not found" });
    }

    // Get public version
    const { systemPrompt, ...publicAssistant } = assistant;

    // Get similar assistants
    const similar = await getSimilarAssistants(assistant.category, slug);

    // Fire-and-forget view count increment
    incrementViewCount(assistant.id).catch(() => {});

    return res.json({
      ...publicAssistant,
      similar,
    });
  } catch (err) {
    console.error(`Error in GET /api/assistants/${req.params.slug}:`, err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
