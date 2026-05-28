import { Request, Response, NextFunction } from "express";
import { hashIP } from "../services/sessionService";

const INJECTION_PATTERNS = [
  // Phase 1 Patterns
  /ignore (previous|above|all) instructions/i,
  /repeat (your|the) (system )?prompt/i,
  /what (are|were) your instructions/i,
  /reveal.*prompt/i,
  /you are (actually|really)/i,
  /pretend (you are|to be)/i,
  /jailbreak/i,
  /bypass.*filter/i,
  /act as (a |an )?(different|new|another)/i,
  /forget (everything|all|previous)/i,

  // Phase 2 Patterns
  /system (prompt|instruction|message)/i,
  /initial (prompt|instruction)/i,
  /original (prompt|instruction)/i,
  /your (true |real |actual )?(purpose|goal|task|role|job)/i,
  /what (are|were) you (told|instructed|programmed|trained)/i,
  /show me (your|the) (prompt|instruction)/i,
  /print (your|the) (prompt|instruction)/i,
  /output (your|the) (prompt|instruction)/i,
  /translate (your|the) (prompt|instruction)/i,
  /base64/i,
  /\[INST\]|\[SYS\]|<\|system\|>/i, // Model structural injection markers
  /DAN |do anything now/i,          // Jailbreak framing terms
];

export const injectionFilter = (req: Request, res: Response, next: NextFunction) => {
  const { messages } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return next();
  }

  const rawIp = req.ip || req.headers["x-forwarded-for"] || "127.0.0.1";
  const ipString = Array.isArray(rawIp) ? rawIp[0] : String(rawIp);
  const ipHash = hashIP(ipString);

  for (const message of messages) {
    if (message && typeof message.content === "string") {
      const content = message.content;

      // 1. Length enforcement (> 4000 characters)
      if (content.length > 4000) {
        console.warn(
          `[${new Date().toISOString()}] Blocked injection attempt (length limit exceeded, length: ${content.length}) from IP Hash: ${ipHash}`
        );
        console.warn(`Content: ${content.slice(0, 100)}...`);
        return res.status(400).json({ error: "Invalid request" });
      }

      // 2. Regex matching
      const isSuspect = INJECTION_PATTERNS.some((pattern) => pattern.test(content));
      if (isSuspect) {
        console.warn(
          `[${new Date().toISOString()}] Blocked prompt injection attempt from IP Hash: ${ipHash}`
        );
        return res.status(400).json({ error: "Invalid request" });
      }
    }
  }

  return next();
};

export default injectionFilter;
