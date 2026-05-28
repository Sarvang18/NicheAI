import sharp from "sharp";
import { uploadToS3, isS3Configured } from "../config/s3";

/**
 * Generates an OG image (1200x630) for an assistant using sharp SVG rendering.
 * Returns a PNG buffer.
 */
export async function generateOGImage(
  name: string,
  description: string,
  category: string,
  avatar: string
): Promise<Buffer> {
  // Truncate description to fit
  const desc = description.length > 100 ? description.slice(0, 97) + "..." : description;
  // Escape XML entities
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const svg = `
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#0f172a"/>
          <stop offset="100%" style="stop-color:#1e1b4b"/>
        </linearGradient>
        <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#3b82f6"/>
          <stop offset="100%" style="stop-color:#8b5cf6"/>
        </linearGradient>
      </defs>

      <!-- Background -->
      <rect width="1200" height="630" fill="url(#bg)"/>

      <!-- Accent bar -->
      <rect x="0" y="0" width="1200" height="4" fill="url(#accent)"/>

      <!-- Grid pattern overlay -->
      <rect width="1200" height="630" fill="none" stroke="#334155" stroke-width="0.5" opacity="0.15"/>

      <!-- Avatar circle -->
      <circle cx="120" cy="315" r="60" fill="#1e293b" stroke="#334155" stroke-width="2"/>
      <text x="120" y="335" font-size="48" text-anchor="middle" fill="white">${esc(avatar)}</text>

      <!-- Category badge -->
      <rect x="220" y="240" width="${category.length * 14 + 24}" height="28" rx="14" fill="#1e293b" stroke="#334155" stroke-width="1"/>
      <text x="232" y="259" font-family="sans-serif" font-size="13" font-weight="600" fill="#94a3b8">${esc(category)}</text>

      <!-- Name -->
      <text x="220" y="310" font-family="sans-serif" font-size="42" font-weight="800" fill="white">${esc(name)}</text>

      <!-- Description -->
      <text x="220" y="355" font-family="sans-serif" font-size="18" fill="#94a3b8">${esc(desc)}</text>

      <!-- Branding -->
      <text x="220" y="430" font-family="sans-serif" font-size="16" fill="#3b82f6" font-weight="700">NicheAI</text>
      <text x="300" y="430" font-family="sans-serif" font-size="14" fill="#475569">Specialized AI Assistants</text>

      <!-- Bottom accent -->
      <rect x="0" y="626" width="1200" height="4" fill="url(#accent)"/>
    </svg>
  `;

  const pngBuffer = await sharp(Buffer.from(svg))
    .png({ quality: 90 })
    .toBuffer();

  return pngBuffer;
}

/**
 * Generates and uploads an OG image to S3. Returns the public URL.
 */
export async function generateAndUploadOGImage(
  slug: string,
  name: string,
  description: string,
  category: string,
  avatar: string
): Promise<string | null> {
  if (!isS3Configured()) return null;

  try {
    const buffer = await generateOGImage(name, description, category, avatar);
    const key = `og/${slug}.png`;
    const url = await uploadToS3(key, buffer, "image/png");
    return url;
  } catch (err) {
    console.error("OG image generation failed:", err);
    return null;
  }
}

export default { generateOGImage, generateAndUploadOGImage };
