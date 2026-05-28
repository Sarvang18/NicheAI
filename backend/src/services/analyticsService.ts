import { isDynamoConfigured, putItem, queryItems, updateItem } from "../config/dynamodb";
import { query } from "../config/database";
import { AssistantAnalyticsRow } from "../types";

const ANALYTICS_TABLE = process.env.DYNAMODB_ANALYTICS_TABLE || "AssistantAnalytics";

/**
 * Tracks a message event for per-assistant analytics.
 * Fire-and-forget DynamoDB write with no errors thrown.
 */
export async function trackMessage(
  assistantId: string,
  sessionUuid: string,
  responseTimeMs: number
): Promise<void> {
  if (!isDynamoConfigured()) return;

  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

  try {
    // Upsert daily analytics counter
    await updateItem(
      ANALYTICS_TABLE,
      { assistantId, date: today },
      "SET messageCount = if_not_exists(messageCount, :zero) + :inc, " +
        "lastSessionUuid = :sess, " +
        "lastResponseTimeMs = :rt, " +
        "updatedAt = :now",
      {
        ":zero": 0,
        ":inc": 1,
        ":sess": sessionUuid,
        ":rt": responseTimeMs,
        ":now": new Date().toISOString(),
      }
    );
  } catch (err) {
    console.error("Analytics trackMessage failed (non-critical):", err);
  }
}

/**
 * Gets per-assistant analytics for the last N days.
 */
export async function getAssistantAnalytics(
  assistantId: string,
  days: number = 7
): Promise<AssistantAnalyticsRow[]> {
  if (!isDynamoConfigured()) return [];

  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startDateStr = startDate.toISOString().split("T")[0];

    const items = await queryItems(
      ANALYTICS_TABLE,
      "assistantId = :aid AND #d >= :start",
      {
        ":aid": assistantId,
        ":start": startDateStr,
      },
      {
        scanIndexForward: true,
        expressionNames: { "#d": "date" },
      }
    );

    return items.map((item) => ({
      date: item.date as string,
      messageCount: (item.messageCount as number) || 0,
      uniqueSessions: (item.uniqueSessions as number) || 0,
      avgResponseTimeMs: (item.lastResponseTimeMs as number) || 0,
    }));
  } catch (err) {
    console.error("getAssistantAnalytics failed:", err);
    return [];
  }
}

/**
 * Rolls up daily DynamoDB analytics into the PG creator_stats table.
 * Intended to be called by a scheduled job once per day.
 */
export async function rollupDailyStats(): Promise<void> {
  if (!process.env.DATABASE_URL) return;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const dateStr = yesterday.toISOString().split("T")[0];

  try {
    // Get all assistants with their creator_ids
    const assistants = await query<{ id: string; creator_id: string }>(
      "SELECT id, creator_id FROM assistants WHERE creator_id IS NOT NULL"
    );

    for (const ast of assistants) {
      if (!ast.creator_id) continue;

      // Query DynamoDB for this assistant's stats for yesterday
      let messageCount = 0;
      if (isDynamoConfigured()) {
        try {
          const items = await queryItems(
            ANALYTICS_TABLE,
            "assistantId = :aid AND #d = :dateStr",
            { ":aid": ast.id, ":dateStr": dateStr },
            { expressionNames: { "#d": "date" } }
          );
          if (items.length > 0) {
            messageCount = (items[0].messageCount as number) || 0;
          }
        } catch (err) {
          console.error(`DynamoDB rollup query failed for ${ast.id}:`, err);
        }
      }

      // Upsert into PG creator_stats
      await query(
        `INSERT INTO creator_stats (creator_id, date, total_messages)
         VALUES ($1, $2, $3)
         ON CONFLICT (creator_id, date)
         DO UPDATE SET total_messages = $3`,
        [ast.creator_id, dateStr, messageCount]
      );
    }

    console.log(`Analytics rollup completed for ${dateStr}`);
  } catch (err) {
    console.error("rollupDailyStats failed:", err);
  }
}

export default {
  trackMessage,
  getAssistantAnalytics,
  rollupDailyStats,
};
