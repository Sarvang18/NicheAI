import { Router, Request, Response } from "express";
import { getAssistantBySlug, incrementMessageCount } from "../services/assistantService";
import { injectionFilter } from "../middleware/injectionFilter";
import { rateLimiter } from "../middleware/rateLimiter";
import { getOrCreateSession, saveMessage, hashIP } from "../services/sessionService";
import { streamChat } from "../services/aiRouter";
import { trackMessage } from "../services/analyticsService";

const router = Router();

router.post(
  "/chat/:slug",
  injectionFilter,
  rateLimiter,
  async (req: Request, res: Response) => {
    try {
      const { slug } = req.params;
      const { messages, sessionId } = req.body;

      // 1. Validate parameters
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Invalid or missing messages array" });
      }

      if (!sessionId || typeof sessionId !== "string") {
        return res.status(400).json({ error: "Missing or invalid sessionId" });
      }

      // 2. Load assistant from DB (Redis-cached)
      const assistant = await getAssistantBySlug(slug);
      if (!assistant) {
        return res.status(404).json({ error: "Assistant not found" });
      }

      // 3. Hash client IP for privacy-preserving session logging
      const rawIp = req.ip || req.headers["x-forwarded-for"] || "127.0.0.1";
      const ipString = Array.isArray(rawIp) ? rawIp[0] : String(rawIp);
      const ipHash = hashIP(ipString);

      // 4. Upsert session log
      await getOrCreateSession(sessionId, ipHash);

      // 5. Save latest user message
      const lastUserMsg = messages[messages.length - 1]?.content || "";
      if (lastUserMsg) {
        await saveMessage(sessionId, assistant.id, "user", lastUserMsg);
      }

      // 6. Set SSE headers and flush
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();

      // 7. Stream response with Gemini -> Groq fallback (now returns StreamResult)
      const result = await streamChat(assistant.systemPrompt, messages, res);

      // 8. On success: save assistant response, increment counts, track analytics
      if (result.fullResponse) {
        await saveMessage(sessionId, assistant.id, "assistant", result.fullResponse);
        
        // Fire and forget increment counter
        incrementMessageCount(assistant.id).catch((err) =>
          console.error("Failed to increment message count:", err)
        );

        // Fire and forget analytics tracking
        trackMessage(assistant.id, sessionId, result.responseTimeMs).catch((err) =>
          console.error("Failed to track analytics:", err)
        );
      }
    } catch (err) {
      console.error("Error in chat route:", err);
      // If headers aren't sent, we can send a JSON error. Otherwise, write SSE error.
      if (!res.headersSent) {
        return res.status(500).json({ error: "Internal server error" });
      } else {
        res.write("data: [ERROR:SERVER_ERROR]\n\n");
        res.end();
      }
    }
  }
);

export default router;
