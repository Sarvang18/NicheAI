import multer from "multer";

/**
 * Multer middleware configured for avatar image uploads.
 * - Memory storage (buffer in req.file.buffer)
 * - 5MB max size
 * - Image MIME types only
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, WebP, and GIF images are allowed"));
    }
  },
});

export const uploadAvatar = upload.single("avatar");

export default { uploadAvatar };
