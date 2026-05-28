import { Router } from "express";
import { uploadAvatar } from "../../middleware/uploadMiddleware";
import { processAndUploadAvatar } from "../../services/imageService";
import { isS3Configured } from "../../config/s3";

const router = Router();

// ── POST /api/creator/upload/avatar — Upload avatar image ──
router.post("/avatar", (req, res, next) => {
  uploadAvatar(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || "Upload failed" });
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!isS3Configured()) {
      return res.status(503).json({ error: "Image upload service is not configured" });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No image file provided" });
    }

    const slug = req.body.slug || `avatar-${Date.now()}`;
    const url = await processAndUploadAvatar(req.file.buffer, req.file.mimetype, slug);

    return res.json({ success: true, url });
  } catch (err: any) {
    console.error("Avatar upload failed:", err);
    return res.status(500).json({ error: err.message || "Upload failed" });
  }
});

export default router;
