import { Response } from "express";
import { ChatMessage } from "../types";
import { streamChat as streamGemini } from "./geminiService";
import { streamChat as streamGroq } from "./groqService";
import { incr } from "../config/redis";

export interface StreamResult {
  fullResponse: string;
  provider: "gemini" | "groq" | "none";
  responseTimeMs: number;
}

export function writeChunk(res: Response, text: string): void {
  res.write(`data: ${JSON.stringify(text)}\n\n`);
}

export function writeDone(res: Response): void {
  res.write("data: [DONE]\n\n");
  res.end();
}

export function writeError(res: Response, code: string): void {
  res.write(`data: [ERROR:${code}]\n\n`);
  res.end();
}

/**
 * Handles smart routing between Gemini and Groq with fallback logic.
 * Returns the full accumulated response, provider used, and response time.
 */
export async function streamChat(
  systemPrompt: string,
  messages: ChatMessage[],
  res: Response
): Promise<StreamResult> {
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  let fullResponse = "";
  const startTime = Date.now();

  try {
    console.log("Attempting Gemini chat stream...");
    const geminiStream = streamGemini(systemPrompt, messages);

    for await (const chunk of geminiStream) {
      if (chunk === "[ERROR: AI unavailable]") {
        throw new Error("Gemini API error or rate limit hit");
      }
      writeChunk(res, chunk);
      fullResponse += chunk;
    }

    console.log("Gemini stream finished successfully.");
    // Increment Gemini usage in background
    incr(`stats:provider:gemini:${today}`).catch((err) =>
      console.error("Failed to increment Gemini stats:", err)
    );

    writeDone(res);
    return {
      fullResponse,
      provider: "gemini",
      responseTimeMs: Date.now() - startTime,
    };
  } catch (geminiError: any) {
    const errorMsg = String(geminiError.message || geminiError).toLowerCase();
    console.warn(`Gemini stream error occurred: ${errorMsg}. Falling back to Groq...`);

    try {
      const groqStream = streamGroq(systemPrompt, messages);

      for await (const chunk of groqStream) {
        if (chunk === "[ERROR:GROQ_FAILED]") {
          throw new Error("Groq API error");
        }
        writeChunk(res, chunk);
        fullResponse += chunk;
      }

      console.log("Groq fallback stream finished successfully.");
      // Increment Groq usage in background
      incr(`stats:provider:groq:${today}`).catch((err) =>
        console.error("Failed to increment Groq stats:", err)
      );

      writeDone(res);
      return {
        fullResponse,
        provider: "groq",
        responseTimeMs: Date.now() - startTime,
      };
    } catch (groqError) {
      console.error("Both Gemini and Groq fallback failed:", groqError);
      writeError(res, "OVERLOADED");
      return {
        fullResponse: "",
        provider: "none",
        responseTimeMs: Date.now() - startTime,
      };
    }
  }
}
export default { streamChat, writeChunk, writeDone, writeError };
