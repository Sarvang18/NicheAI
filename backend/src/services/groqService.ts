import Groq from "groq-sdk";
import { ChatMessage } from "../types";

let groqClient: Groq | null = null;

const getGroqClient = (): Groq => {
  if (!groqClient) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
};

/**
 * Streams the chat conversation with Groq (Llama 3.1 70B).
 * Yields each text chunk as it arrives.
 */
export async function* streamChat(
  systemPrompt: string,
  messages: ChatMessage[]
): AsyncGenerator<string> {
  try {
    const groq = getGroqClient();
    
    // Map roles to match OpenAI/Groq compatible structure
    const formattedMessages = [
      { role: "system" as const, content: systemPrompt },
      ...messages.map((msg) => ({
        role: msg.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: msg.content,
      })),
    ];

    const chatCompletion = await groq.chat.completions.create({
      messages: formattedMessages,
      model: "llama-3.3-70b-versatile",
      temperature: 0.7,
      max_tokens: 2048,
      stream: true,
    });

    for await (const chunk of chatCompletion) {
      const text = chunk.choices[0]?.delta?.content || "";
      if (text) {
        yield text;
      }
    }
  } catch (error) {
    console.error("Error streaming chat with Groq:", error);
    yield "[ERROR:GROQ_FAILED]";
  }
}
