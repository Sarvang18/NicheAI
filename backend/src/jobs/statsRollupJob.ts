import cron from "node-cron";
import { rollupDailyStats } from "../services/analyticsService";
import { cleanExpiredReservations } from "../services/slugService";

/**
 * Runs daily at midnight: rolls up analytics from DynamoDB to PG
 * and cleans up expired slug reservations.
 */
export function startStatsRollupJob(): void {
  // Run daily at midnight
  cron.schedule("0 0 * * *", async () => {
    console.log("[CRON] Starting daily stats rollup...");
    try {
      await rollupDailyStats();
      await cleanExpiredReservations();
      console.log("[CRON] Daily stats rollup completed.");
    } catch (err) {
      console.error("[CRON] Stats rollup failed:", err);
    }
  });

  console.log("Stats rollup cron job scheduled (daily at midnight).");
}
