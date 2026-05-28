import { query } from "../config/database";
import { get, set, del } from "../config/redis";
import { Assistant, PublicAssistant } from "../types";
import { ASSISTANTS as HARDCODED_ASSISTANTS } from "../config/assistants";

// ── In-memory fallback cache built from hardcoded config ──
const fallbackAssistants: Assistant[] = HARDCODED_ASSISTANTS.map((a: any) => ({
  id: a.slug, // Use slug as id for fallback
  slug: a.slug,
  name: a.name,
  description: a.description,
  category: a.category,
  avatar: a.avatar,
  systemPrompt: a.systemPrompt,
  redirectClaude: a.redirectUrls?.claude || undefined,
  redirectChatgpt: a.redirectUrls?.chatgpt || undefined,
  redirectGemini: a.redirectUrls?.gemini || undefined,
  model: a.model,
  isPublished: true,
  creatorId: undefined,
  messageCount: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
}));

/**
 * Maps a database row (snake_case) to the camelCase Assistant interface.
 */
function mapRowToAssistant(row: any): Assistant {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    category: row.category,
    avatar: row.avatar,
    systemPrompt: row.system_prompt,
    redirectClaude: row.redirect_claude || undefined,
    redirectChatgpt: row.redirect_chatgpt || undefined,
    redirectGemini: row.redirect_gemini || undefined,
    model: row.model,
    isPublished: row.is_published,
    creatorId: row.creator_id || undefined,
    messageCount: row.message_count || 0,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    // Phase 3 fields
    isDraft: row.is_draft || false,
    isFeatured: row.is_featured || false,
    avatarUrl: row.avatar_url || undefined,
    ogImageUrl: row.og_image_url || undefined,
    viewCount: row.view_count || 0,
    publishedAt: row.published_at ? new Date(row.published_at) : undefined,
  };
}

/**
 * Strips the systemPrompt field to create a client-safe PublicAssistant.
 */
function stripSystemPrompt(assistant: Assistant): PublicAssistant {
  const { systemPrompt, ...publicData } = assistant;
  return publicData;
}

/**
 * Fetches an assistant config by its URL-safe slug.
 * Employs Redis cache with negative lookup (sentinel) prevention.
 * Falls back to hardcoded config if the database is unavailable.
 */
export async function getAssistantBySlug(slug: string): Promise<Assistant | null> {
  const cacheKey = `assistant:slug:${slug}`;
  const notFoundKey = `assistant:slug:${slug}:notfound`;

  try {
    // 1. Check not-found sentinel
    const isNotFound = await get(notFoundKey);
    if (isNotFound) return fallbackAssistants.find((a) => a.slug === slug) || null;

    // 2. Check cache
    const cached = await get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as Assistant;
    }
  } catch (err) {
    console.error("Cache read error in getAssistantBySlug:", err);
  }

  // 3. Try DB if DATABASE_URL is set
  if (process.env.DATABASE_URL) {
    try {
      const rows = await query<any>(
        "SELECT * FROM assistants WHERE slug = $1 AND is_published = true",
        [slug]
      );

      if (rows.length === 0) {
        // Set negative cache for 60 seconds
        await set(notFoundKey, "1", 60);
        // Still try fallback
        return fallbackAssistants.find((a) => a.slug === slug) || null;
      }

      const assistant = mapRowToAssistant(rows[0]);

      // 4. Cache in Redis for 5 minutes (300 seconds)
      await set(cacheKey, JSON.stringify(assistant), 300);

      return assistant;
    } catch (dbErr) {
      console.error("DB read error in getAssistantBySlug, using fallback:", dbErr);
    }
  }

  // 4. Fallback to hardcoded config
  return fallbackAssistants.find((a) => a.slug === slug) || null;
}

/**
 * Retrieves all published assistants, sorted by message count.
 * Falls back to hardcoded config if the database is unavailable.
 */
export async function getAllAssistants(): Promise<PublicAssistant[]> {
  const cacheKey = "assistants:list:all";

  try {
    const cached = await get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as PublicAssistant[];
    }
  } catch (err) {
    console.error("Cache read error in getAllAssistants:", err);
  }

  // Try DB if DATABASE_URL is set
  if (process.env.DATABASE_URL) {
    try {
      const rows = await query<any>(
        "SELECT * FROM assistants WHERE is_published = true ORDER BY message_count DESC, name ASC"
      );

      if (rows.length > 0) {
        const list = rows.map(mapRowToAssistant).map(stripSystemPrompt);
        // Cache list for 2 minutes (120 seconds)
        await set(cacheKey, JSON.stringify(list), 120);
        return list;
      }
    } catch (dbErr) {
      console.error("DB read error in getAllAssistants, using fallback:", dbErr);
    }
  }

  // Fallback to hardcoded config
  return fallbackAssistants.map(stripSystemPrompt);
}

/**
 * Retrieves published assistants filtering by category.
 * Falls back to hardcoded config if the database is unavailable.
 */
export async function getAssistantsByCategory(category: string): Promise<PublicAssistant[]> {
  const cacheKey = `assistants:list:category:${category}`;

  try {
    const cached = await get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as PublicAssistant[];
    }
  } catch (err) {
    console.error("Cache read error in getAssistantsByCategory:", err);
  }

  if (process.env.DATABASE_URL) {
    try {
      const rows = await query<any>(
        "SELECT * FROM assistants WHERE category = $1 AND is_published = true ORDER BY message_count DESC, name ASC",
        [category]
      );

      if (rows.length > 0) {
        const list = rows.map(mapRowToAssistant).map(stripSystemPrompt);
        await set(cacheKey, JSON.stringify(list), 120);
        return list;
      }
    } catch (dbErr) {
      console.error("DB read error in getAssistantsByCategory, using fallback:", dbErr);
    }
  }

  // Fallback to hardcoded config
  return fallbackAssistants
    .filter((a) => a.category === category)
    .map(stripSystemPrompt);
}

/**
 * Increments the message count of an assistant and purges related caches.
 */
export async function incrementMessageCount(assistantId: string): Promise<void> {
  if (!process.env.DATABASE_URL) return; // Skip if no DB

  try {
    const rows = await query<any>(
      "UPDATE assistants SET message_count = message_count + 1 WHERE id = $1 RETURNING slug, category",
      [assistantId]
    );

    if (rows.length > 0) {
      const { slug, category } = rows[0];
      Promise.all([
        del(`assistant:slug:${slug}`),
        del("assistants:list:all"),
        del(`assistants:list:category:${category}`),
      ]).catch((err) => console.error("Cache purge failed on message increment:", err));
    }
  } catch (dbErr) {
    console.error("Failed to increment message count in DB:", dbErr);
  }
}

/**
 * Increments the view count of an assistant (fire-and-forget).
 */
export async function incrementViewCount(assistantId: string): Promise<void> {
  if (!process.env.DATABASE_URL) return;

  try {
    await query(
      "UPDATE assistants SET view_count = COALESCE(view_count, 0) + 1 WHERE id = $1",
      [assistantId]
    );
  } catch (err) {
    console.error("Failed to increment view count:", err);
  }
}

/**
 * Fetches similar assistants in the same category, excluding the active slug.
 * Falls back to hardcoded config if the database is unavailable.
 */
export async function getSimilarAssistants(
  category: string,
  excludeSlug: string
): Promise<PublicAssistant[]> {
  if (process.env.DATABASE_URL) {
    try {
      const rows = await query<any>(
        `SELECT * FROM assistants 
         WHERE category = $1 AND slug != $2 AND is_published = true 
         ORDER BY message_count DESC 
         LIMIT 3`,
        [category, excludeSlug]
      );

      if (rows.length > 0) {
        return rows.map(mapRowToAssistant).map(stripSystemPrompt);
      }
    } catch (dbErr) {
      console.error("Failed to fetch similar assistants from DB:", dbErr);
    }
  }

  // Fallback to hardcoded config
  return fallbackAssistants
    .filter((a) => a.category === category && a.slug !== excludeSlug)
    .slice(0, 3)
    .map(stripSystemPrompt);
}

/**
 * Fetches distinct categories.
 * Falls back to hardcoded config if the database is unavailable.
 */
export async function getDistinctCategories(): Promise<string[]> {
  if (process.env.DATABASE_URL) {
    try {
      const rows = await query<any>(
        "SELECT DISTINCT category FROM assistants WHERE is_published = true ORDER BY category ASC"
      );
      if (rows.length > 0) {
        return rows.map((r) => r.category);
      }
    } catch (dbErr) {
      console.error("Failed to fetch categories from DB:", dbErr);
    }
  }

  // Fallback: extract unique categories from hardcoded list
  return [...new Set(fallbackAssistants.map((a) => a.category))].sort();
}

// ── Phase 3: Creator CRUD Operations ──

/**
 * Creates a new assistant as a draft.
 */
export async function createAssistant(data: {
  slug: string;
  name: string;
  category: string;
  description: string;
  systemPrompt: string;
  avatar: string;
  model?: string;
  redirectClaude?: string;
  redirectChatgpt?: string;
  redirectGemini?: string;
  creatorId: string;
  isDraft?: boolean;
}): Promise<Assistant> {
  const isDraft = data.isDraft !== false; // Default to draft

  const sql = `
    INSERT INTO assistants (
      slug, name, description, category, avatar, system_prompt, model,
      redirect_claude, redirect_chatgpt, redirect_gemini, 
      creator_id, is_published, is_draft
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING *
  `;

  const rows = await query<any>(sql, [
    data.slug.trim().toLowerCase(),
    data.name.trim(),
    data.description.trim(),
    data.category.trim(),
    data.avatar.trim(),
    data.systemPrompt.trim(),
    data.model || "gemini-1.5-flash",
    data.redirectClaude?.trim() || null,
    data.redirectChatgpt?.trim() || null,
    data.redirectGemini?.trim() || null,
    data.creatorId,
    !isDraft, // published = !draft
    isDraft,
  ]);

  // Invalidate caches
  await del("assistants:list:all").catch(() => {});
  await del(`assistants:list:category:${data.category.trim()}`).catch(() => {});

  return mapRowToAssistant(rows[0]);
}

/**
 * Updates an existing assistant owned by the creator.
 */
export async function updateAssistant(
  slug: string,
  creatorId: string,
  data: {
    name?: string;
    category?: string;
    description?: string;
    systemPrompt?: string;
    avatar?: string;
    model?: string;
    redirectClaude?: string;
    redirectChatgpt?: string;
    redirectGemini?: string;
  }
): Promise<Assistant | null> {
  // Build dynamic UPDATE
  const setClauses: string[] = [];
  const params: any[] = [];
  let idx = 1;

  if (data.name !== undefined) { setClauses.push(`name = $${idx++}`); params.push(data.name.trim()); }
  if (data.category !== undefined) { setClauses.push(`category = $${idx++}`); params.push(data.category.trim()); }
  if (data.description !== undefined) { setClauses.push(`description = $${idx++}`); params.push(data.description.trim()); }
  if (data.systemPrompt !== undefined) { setClauses.push(`system_prompt = $${idx++}`); params.push(data.systemPrompt.trim()); }
  if (data.avatar !== undefined) { setClauses.push(`avatar = $${idx++}`); params.push(data.avatar.trim()); }
  if (data.model !== undefined) { setClauses.push(`model = $${idx++}`); params.push(data.model); }
  if (data.redirectClaude !== undefined) { setClauses.push(`redirect_claude = $${idx++}`); params.push(data.redirectClaude?.trim() || null); }
  if (data.redirectChatgpt !== undefined) { setClauses.push(`redirect_chatgpt = $${idx++}`); params.push(data.redirectChatgpt?.trim() || null); }
  if (data.redirectGemini !== undefined) { setClauses.push(`redirect_gemini = $${idx++}`); params.push(data.redirectGemini?.trim() || null); }

  if (setClauses.length === 0) return null;

  setClauses.push(`updated_at = NOW()`);
  params.push(slug, creatorId);

  const sql = `
    UPDATE assistants SET ${setClauses.join(", ")}
    WHERE slug = $${idx++} AND creator_id = $${idx++}
    RETURNING *
  `;

  const rows = await query<any>(sql, params);
  if (rows.length === 0) return null;

  // Invalidate caches
  await del(`assistant:slug:${slug}`).catch(() => {});
  await del("assistants:list:all").catch(() => {});

  return mapRowToAssistant(rows[0]);
}

/**
 * Publishes a draft assistant.
 */
export async function publishAssistant(slug: string, creatorId: string): Promise<Assistant | null> {
  const rows = await query<any>(
    `UPDATE assistants 
     SET is_published = true, is_draft = false, published_at = NOW(), updated_at = NOW()
     WHERE slug = $1 AND creator_id = $2
     RETURNING *`,
    [slug, creatorId]
  );

  if (rows.length === 0) return null;

  // Invalidate caches
  await del(`assistant:slug:${slug}`).catch(() => {});
  await del("assistants:list:all").catch(() => {});

  return mapRowToAssistant(rows[0]);
}

/**
 * Unpublishes an assistant (makes it a draft again).
 */
export async function unpublishAssistant(slug: string, creatorId: string): Promise<Assistant | null> {
  const rows = await query<any>(
    `UPDATE assistants 
     SET is_published = false, is_draft = true, updated_at = NOW()
     WHERE slug = $1 AND creator_id = $2
     RETURNING *`,
    [slug, creatorId]
  );

  if (rows.length === 0) return null;

  await del(`assistant:slug:${slug}`).catch(() => {});
  await del("assistants:list:all").catch(() => {});

  return mapRowToAssistant(rows[0]);
}

/**
 * Deletes an assistant owned by the creator.
 */
export async function deleteAssistant(slug: string, creatorId: string): Promise<boolean> {
  const rows = await query<any>(
    "DELETE FROM assistants WHERE slug = $1 AND creator_id = $2 RETURNING slug, category",
    [slug, creatorId]
  );

  if (rows.length === 0) return false;

  // Invalidate caches
  const { category } = rows[0];
  await del(`assistant:slug:${slug}`).catch(() => {});
  await del("assistants:list:all").catch(() => {});
  await del(`assistants:list:category:${category}`).catch(() => {});

  return true;
}

/**
 * Gets all assistants owned by a creator (including drafts).
 */
export async function getCreatorAssistants(creatorId: string): Promise<Assistant[]> {
  if (!process.env.DATABASE_URL) return [];

  const rows = await query<any>(
    "SELECT * FROM assistants WHERE creator_id = $1 ORDER BY created_at DESC",
    [creatorId]
  );

  return rows.map(mapRowToAssistant);
}

/**
 * Gets a specific assistant by slug, owned by the creator (including drafts).
 */
export async function getCreatorAssistantBySlug(slug: string, creatorId: string): Promise<Assistant | null> {
  if (!process.env.DATABASE_URL) return null;

  const rows = await query<any>(
    "SELECT * FROM assistants WHERE slug = $1 AND creator_id = $2",
    [slug, creatorId]
  );

  if (rows.length === 0) return null;
  return mapRowToAssistant(rows[0]);
}

/**
 * Gets featured assistants.
 */
export async function getFeaturedAssistants(): Promise<PublicAssistant[]> {
  if (!process.env.DATABASE_URL) return fallbackAssistants.slice(0, 4).map(stripSystemPrompt);

  try {
    const rows = await query<any>(
      `SELECT a.* FROM assistants a
       WHERE a.is_published = true AND a.is_featured = true
       ORDER BY a.message_count DESC
       LIMIT 6`
    );

    if (rows.length > 0) {
      return rows.map(mapRowToAssistant).map(stripSystemPrompt);
    }

    // Fallback: return top by message count
    const topRows = await query<any>(
      `SELECT * FROM assistants WHERE is_published = true ORDER BY message_count DESC LIMIT 6`
    );
    return topRows.map(mapRowToAssistant).map(stripSystemPrompt);
  } catch (err) {
    console.error("getFeaturedAssistants failed:", err);
    return fallbackAssistants.slice(0, 4).map(stripSystemPrompt);
  }
}

/**
 * Gets trending assistants (most messages in the last 7 days).
 */
export async function getTrendingAssistants(): Promise<PublicAssistant[]> {
  if (!process.env.DATABASE_URL) return fallbackAssistants.slice(0, 6).map(stripSystemPrompt);

  try {
    const rows = await query<any>(
      `SELECT * FROM assistants 
       WHERE is_published = true 
       ORDER BY message_count DESC, view_count DESC 
       LIMIT 6`
    );
    return rows.map(mapRowToAssistant).map(stripSystemPrompt);
  } catch (err) {
    console.error("getTrendingAssistants failed:", err);
    return fallbackAssistants.slice(0, 6).map(stripSystemPrompt);
  }
}

/**
 * Gets newest assistants (most recently published).
 */
export async function getNewestAssistants(): Promise<PublicAssistant[]> {
  if (!process.env.DATABASE_URL) return fallbackAssistants.slice(0, 6).map(stripSystemPrompt);

  try {
    const rows = await query<any>(
      `SELECT * FROM assistants 
       WHERE is_published = true 
       ORDER BY COALESCE(published_at, created_at) DESC 
       LIMIT 6`
    );
    return rows.map(mapRowToAssistant).map(stripSystemPrompt);
  } catch (err) {
    console.error("getNewestAssistants failed:", err);
    return fallbackAssistants.slice(0, 6).map(stripSystemPrompt);
  }
}

export default {
  getAssistantBySlug,
  getAllAssistants,
  getAssistantsByCategory,
  incrementMessageCount,
  incrementViewCount,
  getSimilarAssistants,
  getDistinctCategories,
  createAssistant,
  updateAssistant,
  publishAssistant,
  unpublishAssistant,
  deleteAssistant,
  getCreatorAssistants,
  getCreatorAssistantBySlug,
  getFeaturedAssistants,
  getTrendingAssistants,
  getNewestAssistants,
};
