import sharp from "sharp";
import { uploadToS3, isS3Configured } from "../config/s3";

// Allowed image MIME types
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// Magic bytes for validation
const MAGIC_BYTES: Record<string, number[]> = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47],
  "image/gif": [0x47, 0x49, 0x46],
  "image/webp": [0x52, 0x49, 0x46, 0x46], // RIFF header
};

/**
 * Validates that a buffer contains a real image by checking magic bytes.
 */
export function validateImageBuffer(buffer: Buffer, mimeType: string): boolean {
  if (!ALLOWED_TYPES.includes(mimeType)) return false;

  const expectedBytes = MAGIC_BYTES[mimeType];
  if (!expectedBytes) return true; // Skip check for unknown types

  for (let i = 0; i < expectedBytes.length; i++) {
    if (buffer[i] !== expectedBytes[i]) return false;
  }
  return true;
}

/**
 * Processes an avatar image: resize to 256x256, convert to WebP, upload to S3.
 * Returns the public URL of the uploaded avatar.
 */
export async function processAndUploadAvatar(
  buffer: Buffer,
  mimeType: string,
  slug: string
): Promise<string> {
  if (!isS3Configured()) {
    throw new Error("S3 is not configured for image uploads");
  }

  if (!validateImageBuffer(buffer, mimeType)) {
    throw new Error("Invalid image file");
  }

  // Resize and convert to WebP
  const processed = await sharp(buffer)
    .resize(256, 256, { fit: "cover", position: "center" })
    .webp({ quality: 85 })
    .toBuffer();

  const key = `avatars/${slug}-${Date.now()}.webp`;
  const url = await uploadToS3(key, processed, "image/webp");

  return url;
}

export default {
  validateImageBuffer,
  processAndUploadAvatar,
};
