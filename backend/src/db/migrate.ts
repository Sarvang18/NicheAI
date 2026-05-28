import { Pool } from "pg";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const MIGRATIONS_DIR = path.join(__dirname, "migrations");

/**
 * Runs all SQL migration files in order.
 * Tracks applied migrations in a `_migrations` table.
 */
async function migrate() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is not set. Cannot run migrations.");
    process.exit(1);
  }

  const pool = new Pool({ connectionString });

  try {
    // Create migrations tracking table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        applied_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Detect if we should baseline: if creators table exists but 001_initial.sql is not in _migrations
    const { rows: tableCheck } = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'creators'
      );
    `);
    const creatorsTableExists = tableCheck[0]?.exists;

    if (creatorsTableExists) {
      await pool.query(`
        INSERT INTO _migrations (name) 
        VALUES ('001_initial.sql') 
        ON CONFLICT (name) DO NOTHING
      `);
    }

    // Get already-applied migrations
    const { rows: applied } = await pool.query("SELECT name FROM _migrations ORDER BY name");
    const appliedSet = new Set(applied.map((r: any) => r.name));

    // Read migration files
    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    if (files.length === 0) {
      console.log("No migration files found.");
      return;
    }

    let count = 0;
    for (const file of files) {
      if (appliedSet.has(file)) {
        console.log(`[SKIP] ${file} (already applied)`);
        continue;
      }

      console.log(`[RUN]  ${file}...`);
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");

      try {
        await pool.query("BEGIN");
        await pool.query(sql);
        await pool.query("INSERT INTO _migrations (name) VALUES ($1)", [file]);
        await pool.query("COMMIT");
        console.log(`[OK]   ${file} applied successfully.`);
        count++;
      } catch (err: any) {
        await pool.query("ROLLBACK");
        console.error(`[FAIL] ${file}: ${err.message}`);
        process.exit(1);
      }
    }

    console.log(`\nMigration complete. ${count} new migration(s) applied.`);
  } finally {
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error("Migration runner failed:", err);
  process.exit(1);
});
