import path from "path";
import dotenv from "dotenv";

// Load environment variables from backend/.env before importing config
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { query, default as pool } from "../config/database";
import { ASSISTANTS } from "../config/assistants";

async function runSeed() {
  console.log("Starting database seeding...");

  if (!process.env.DATABASE_URL) {
    console.error("❌ ERROR: DATABASE_URL is not set in environment variables.");
    process.exit(1);
  }

  let successCount = 0;

  try {
    for (const assistant of ASSISTANTS) {
      console.log(`Seeding assistant: ${assistant.name} (${assistant.slug})...`);

      const redirectClaude = assistant.redirectUrls?.claude || null;
      const redirectChatgpt = assistant.redirectUrls?.chatgpt || null;
      const redirectGemini = assistant.redirectUrls?.gemini || null;

      const sql = `
        INSERT INTO assistants (
          slug, 
          name, 
          description, 
          category, 
          avatar, 
          system_prompt, 
          redirect_claude, 
          redirect_chatgpt, 
          redirect_gemini, 
          model,
          is_published
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true)
        ON CONFLICT (slug) 
        DO UPDATE SET
          name = EXCLUDED.name,
          description = EXCLUDED.description,
          category = EXCLUDED.category,
          avatar = EXCLUDED.avatar,
          system_prompt = EXCLUDED.system_prompt,
          redirect_claude = EXCLUDED.redirect_claude,
          redirect_chatgpt = EXCLUDED.redirect_chatgpt,
          redirect_gemini = EXCLUDED.redirect_gemini,
          model = EXCLUDED.model,
          updated_at = NOW()
      `;

      await query(sql, [
        assistant.slug,
        assistant.name,
        assistant.description,
        assistant.category,
        assistant.avatar,
        assistant.systemPrompt,
        redirectClaude,
        redirectChatgpt,
        redirectGemini,
        "gemini-2.5-flash", // Upgrade all models to gemini-2.5-flash for Phase 2
      ]);

      successCount++;
    }

    console.log(`\n✅ SUCCESS: Successfully seeded ${successCount} assistants into the database!`);
  } catch (error) {
    console.error("❌ Seeding failed with error:", error);
  } finally {
    // End the pool connection to exit script cleanly
    await pool.end();
    console.log("Database connection pool closed.");
  }
}

runSeed();
