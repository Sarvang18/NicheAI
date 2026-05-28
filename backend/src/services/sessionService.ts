import crypto from "crypto";
import { query } from "../config/database";
import { ChatMessage } from "../types";
import { isDynamoConfigured, putItem, queryItems, getTTL } from "../config/dynamodb";

const MESSAGES_TABLE = process.env.DYNAMODB_MESSAGES_TABLE || "ChatMessages";

/**
 * Generates a SHA-256 hash of a client's IP address for rate-limiting and session tracking.
 * Never stores raw IP addresses in compliance with privacy guidelines.
 */
export function hashIP(ip: string): string {
  return crypto.createHash("sha256").update(ip || "127.0.0.1").digest("hex");
}

/**
 * Creates a session or updates last-seen stats if it already exists.
 * Silently skips if DATABASE_URL is not configured.
 */
export async function getOrCreateSession(
  sessionUuid: string,
  ipHash: string
): Promise<void> {
  if (!process.env.DATABASE_URL) return; // Skip if no DB

  try {
    const sql = `
      INSERT INTO sessions (session_uuid, ip_hash)
      VALUES ($1, $2)
      ON CONFLICT (session_uuid) 
      DO UPDATE SET 
        last_seen_at = NOW(), 
        message_count = sessions.message_count + 1
    `;
    await query(sql, [sessionUuid, ipHash]);
  } catch (err) {
    console.error("Session upsert failed (non-critical):", err);
  }
}

/**
 * Saves a user or assistant message.
 * Routes to DynamoDB if configured, otherwise falls back to PostgreSQL.
 */
export async function saveMessage(
  sessionUuid: string,
  assistantId: string,
  role: "user" | "assistant",
  content: string
): Promise<void> {
  // Try DynamoDB first
  if (isDynamoConfigured()) {
    try {
      const messageId = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      await putItem(MESSAGES_TABLE, {
        sessionId: `${sessionUuid}#${assistantId}`,
        messageId,
        sessionUuid,
        assistantId,
        role,
        content,
        createdAt: new Date().toISOString(),
        ttl: getTTL(90), // 90 day TTL
      });
      return;
    } catch (err) {
      console.error("DynamoDB saveMessage failed, falling back to PG:", err);
    }
  }

  // PostgreSQL fallback
  if (!process.env.DATABASE_URL) return;

  try {
    const sql = `
      INSERT INTO messages (session_uuid, assistant_id, role, content)
      VALUES ($1, $2, $3, $4)
    `;
    await query(sql, [sessionUuid, assistantId, role, content]);
  } catch (err) {
    console.error("Message save failed (non-critical):", err);
  }
}

/**
 * Fetches the chronological history of a specific session and assistant.
 * Reads from DynamoDB if configured, otherwise falls back to PostgreSQL.
 */
export async function getSessionHistory(
  sessionUuid: string,
  assistantId: string,
  limit: number = 20
): Promise<ChatMessage[]> {
  // Try DynamoDB first
  if (isDynamoConfigured()) {
    try {
      const items = await queryItems(
        MESSAGES_TABLE,
        "sessionId = :sid",
        { ":sid": `${sessionUuid}#${assistantId}` },
        { limit, scanIndexForward: true }
      );
      return items.map((item) => ({
        role: item.role as "user" | "assistant",
        content: item.content as string,
      }));
    } catch (err) {
      console.error("DynamoDB getSessionHistory failed, falling back to PG:", err);
    }
  }

  // PostgreSQL fallback
  if (!process.env.DATABASE_URL) return [];

  try {
    const sql = `
      SELECT role, content 
      FROM messages
      WHERE session_uuid = $1 AND assistant_id = $2
      ORDER BY created_at DESC 
      LIMIT $3
    `;
    const rows = await query<{ role: string; content: string }>(sql, [
      sessionUuid,
      assistantId,
      limit,
    ]);
    
    return rows.reverse().map((r) => ({
      role: r.role as "user" | "assistant",
      content: r.content,
    }));
  } catch (err) {
    console.error("Session history fetch failed (non-critical):", err);
    return [];
  }
}

export default {
  hashIP,
  getOrCreateSession,
  saveMessage,
  getSessionHistory,
};
