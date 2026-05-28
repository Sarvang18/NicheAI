import { query } from "../config/database";
import { SlugAvailability } from "../types";

// Reserved slugs that cannot be used by creators
const RESERVED_SLUGS = new Set([
  "admin", "api", "auth", "browse", "chat", "create", "creator",
  "dashboard", "edit", "featured", "health", "internal", "login",
  "logout", "new", "settings", "sitemap", "trending", "upload",
]);

/**
 * Validates slug format: lowercase alphanumeric + hyphens, 2-60 chars.
 */
export function isValidSlugFormat(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(slug) && slug.length >= 2 && slug.length <= 60;
}

/**
 * Generates a slug from a name string.
 */
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

/**
 * Checks if a slug is available (not taken in DB, not reserved, not reserved by another creator).
 */
export async function checkSlugAvailable(
  slug: string,
  excludeCreatorId?: string
): Promise<SlugAvailability> {
  const normalizedSlug = slug.toLowerCase().trim();

  // Check reserved list
  if (RESERVED_SLUGS.has(normalizedSlug)) {
    return {
      available: false,
      slug: normalizedSlug,
      suggestions: generateSuggestions(normalizedSlug),
    };
  }

  // Check format
  if (!isValidSlugFormat(normalizedSlug)) {
    return {
      available: false,
      slug: normalizedSlug,
      suggestions: [],
    };
  }

  if (!process.env.DATABASE_URL) {
    return { available: true, slug: normalizedSlug };
  }

  try {
    // Check assistants table
    const existing = await query<{ id: string }>(
      "SELECT id FROM assistants WHERE slug = $1",
      [normalizedSlug]
    );
    if (existing.length > 0) {
      return {
        available: false,
        slug: normalizedSlug,
        suggestions: generateSuggestions(normalizedSlug),
      };
    }

    // Check slug reservations (by other creators)
    const reserved = await query<{ creator_id: string }>(
      "SELECT creator_id FROM slug_reservations WHERE slug = $1 AND expires_at > NOW()",
      [normalizedSlug]
    );
    if (reserved.length > 0 && reserved[0].creator_id !== excludeCreatorId) {
      return {
        available: false,
        slug: normalizedSlug,
        suggestions: generateSuggestions(normalizedSlug),
      };
    }

    return { available: true, slug: normalizedSlug };
  } catch (err) {
    console.error("checkSlugAvailable failed:", err);
    return { available: true, slug: normalizedSlug }; // Optimistic fallback
  }
}

/**
 * Reserves a slug for a creator for 30 minutes.
 */
export async function reserveSlug(slug: string, creatorId: string): Promise<void> {
  if (!process.env.DATABASE_URL) return;

  try {
    await query(
      `INSERT INTO slug_reservations (slug, creator_id)
       VALUES ($1, $2)
       ON CONFLICT (slug) DO UPDATE SET
         creator_id = $2,
         reserved_at = NOW(),
         expires_at = NOW() + INTERVAL '30 minutes'`,
      [slug.toLowerCase(), creatorId]
    );
  } catch (err) {
    console.error("reserveSlug failed:", err);
  }
}

/**
 * Releases a slug reservation.
 */
export async function releaseSlug(slug: string): Promise<void> {
  if (!process.env.DATABASE_URL) return;

  try {
    await query("DELETE FROM slug_reservations WHERE slug = $1", [slug.toLowerCase()]);
  } catch (err) {
    console.error("releaseSlug failed:", err);
  }
}

/**
 * Cleans up expired slug reservations. Called by cron.
 */
export async function cleanExpiredReservations(): Promise<void> {
  if (!process.env.DATABASE_URL) return;

  try {
    const result = await query(
      "DELETE FROM slug_reservations WHERE expires_at < NOW()"
    );
    console.log("Cleaned expired slug reservations");
  } catch (err) {
    console.error("cleanExpiredReservations failed:", err);
  }
}

/**
 * Generates alternative slug suggestions.
 */
function generateSuggestions(slug: string): string[] {
  const rand = Math.floor(Math.random() * 900) + 100;
  return [
    `${slug}-ai`,
    `${slug}-helper`,
    `${slug}-${rand}`,
  ];
}

export default {
  isValidSlugFormat,
  generateSlug,
  checkSlugAvailable,
  reserveSlug,
  releaseSlug,
  cleanExpiredReservations,
};
