import { Router } from "express";
import {
  getCreatorAssistants,
  getCreatorAssistantBySlug,
  createAssistant,
  updateAssistant,
  publishAssistant,
  unpublishAssistant,
  deleteAssistant,
} from "../../services/assistantService";
import { checkSlugAvailable, reserveSlug, releaseSlug } from "../../services/slugService";
import { validateBody } from "../../middleware/validateRequest";
import { createAssistantSchema, updateAssistantSchema } from "../../schemas/assistantSchemas";

const router = Router();

// ── GET /api/creator/assistants — List all creator's assistants ──
router.get("/", async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    if (!creatorId) return res.status(401).json({ error: "Unauthorized" });

    const assistants = await getCreatorAssistants(creatorId);
    // Strip system prompt for list response
    const safe = assistants.map((a) => {
      const { systemPrompt, ...rest } = a;
      return rest;
    });

    return res.json({ assistants: safe });
  } catch (err) {
    console.error("Failed to fetch creator assistants:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /api/creator/assistants — Create new assistant ──
router.post("/", validateBody(createAssistantSchema), async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    if (!creatorId) return res.status(401).json({ error: "Unauthorized" });

    const { slug } = req.body;

    // Check slug availability
    const slugCheck = await checkSlugAvailable(slug, creatorId);
    if (!slugCheck.available) {
      return res.status(400).json({
        errors: [{ field: "slug", message: "This slug is already taken." }],
        suggestions: slugCheck.suggestions,
      });
    }

    const assistant = await createAssistant({
      ...req.body,
      creatorId,
      isDraft: true, // Always start as draft
    });

    // Release any slug reservation
    await releaseSlug(slug).catch(() => {});

    return res.status(201).json({ success: true, assistant });
  } catch (err) {
    console.error("Failed to create assistant:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/creator/assistants/check-slug/:slug — Check slug availability ──
router.get("/check-slug/:slug", async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    const result = await checkSlugAvailable(req.params.slug, creatorId);
    return res.json(result);
  } catch (err) {
    console.error("Slug check failed:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /api/creator/assistants/reserve-slug — Reserve a slug temporarily ──
router.post("/reserve-slug", async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    if (!creatorId) return res.status(401).json({ error: "Unauthorized" });

    const { slug } = req.body;
    if (!slug) return res.status(400).json({ error: "Slug is required" });

    const check = await checkSlugAvailable(slug, creatorId);
    if (!check.available) {
      return res.status(400).json({ error: "Slug is not available", suggestions: check.suggestions });
    }

    await reserveSlug(slug, creatorId);
    return res.json({ success: true, slug });
  } catch (err) {
    console.error("Slug reservation failed:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/creator/assistants/:slug — Get single assistant (with system prompt for editing) ──
router.get("/:slug", async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    if (!creatorId) return res.status(401).json({ error: "Unauthorized" });

    const assistant = await getCreatorAssistantBySlug(req.params.slug, creatorId);
    if (!assistant) return res.status(404).json({ error: "Assistant not found" });

    return res.json({ assistant });
  } catch (err) {
    console.error("Failed to fetch assistant:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── PATCH /api/creator/assistants/:slug — Update assistant ──
router.patch("/:slug", validateBody(updateAssistantSchema), async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    if (!creatorId) return res.status(401).json({ error: "Unauthorized" });

    const updated = await updateAssistant(req.params.slug, creatorId, req.body);
    if (!updated) return res.status(404).json({ error: "Assistant not found or not owned by you" });

    return res.json({ success: true, assistant: updated });
  } catch (err) {
    console.error("Failed to update assistant:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /api/creator/assistants/:slug/publish — Publish assistant ──
router.post("/:slug/publish", async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    if (!creatorId) return res.status(401).json({ error: "Unauthorized" });

    const published = await publishAssistant(req.params.slug, creatorId);
    if (!published) return res.status(404).json({ error: "Assistant not found or not owned by you" });

    return res.json({ success: true, assistant: published });
  } catch (err) {
    console.error("Failed to publish assistant:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /api/creator/assistants/:slug/unpublish — Unpublish assistant ──
router.post("/:slug/unpublish", async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    if (!creatorId) return res.status(401).json({ error: "Unauthorized" });

    const unpublished = await unpublishAssistant(req.params.slug, creatorId);
    if (!unpublished) return res.status(404).json({ error: "Assistant not found or not owned by you" });

    return res.json({ success: true, assistant: unpublished });
  } catch (err) {
    console.error("Failed to unpublish assistant:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ── DELETE /api/creator/assistants/:slug — Delete assistant ──
router.delete("/:slug", async (req, res) => {
  try {
    const creatorId = req.creator?.creatorId;
    if (!creatorId) return res.status(401).json({ error: "Unauthorized" });

    const deleted = await deleteAssistant(req.params.slug, creatorId);
    if (!deleted) return res.status(404).json({ error: "Assistant not found or not owned by you" });

    return res.json({ success: true });
  } catch (err) {
    console.error("Failed to delete assistant:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
