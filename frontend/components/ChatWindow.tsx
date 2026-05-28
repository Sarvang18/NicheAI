"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Send, Trash2, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { Assistant, Message } from "../types";
import MessageBubble from "./MessageBubble";
import { v4 as uuidv4 } from "uuid";

import { useSession } from "../hooks/useSession";

interface ChatWindowProps {
  assistant: Assistant;
}

const MAX_HISTORY = 50;

export default function ChatWindow({ assistant }: ChatWindowProps) {
  const { slug, name, avatar } = assistant;

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const { sessionId } = useSession();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── 1. Mount: load history ────────────────────────────────────
  useEffect(() => {
    const stored = localStorage.getItem(`niche_ai_chat_${slug}`);
    if (stored) {
      try {
        setMessages(JSON.parse(stored) as Message[]);
      } catch {
        setMessages([makeWelcome()]);
      }
    } else {
      setMessages([makeWelcome()]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  function makeWelcome(): Message {
    return {
      id: "welcome",
      role: "assistant",
      content: `Hi! I'm **${name}**. ${assistant.description}\n\nWhat would you like to explore today?`,
      timestamp: new Date().toISOString(),
    };
  }

  // ── 2. Persist history ─────────────────────────────────────────────────────
  const persist = useCallback(
    (msgs: Message[]) => {
      localStorage.setItem(
        `niche_ai_chat_${slug}`,
        JSON.stringify(msgs.slice(-MAX_HISTORY))
      );
    },
    [slug]
  );

  // ── 3. Auto-scroll ─────────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── 4. Textarea auto-resize ────────────────────────────────────────────────
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }, [inputValue]);

  // ── 5. Clear history ───────────────────────────────────────────────────────
  const handleClear = () => {
    if (!confirm("Clear this chat history?")) return;
    localStorage.removeItem(`niche_ai_chat_${slug}`);
    setMessages([makeWelcome()]);
  };

  // ── 6. Send message ────────────────────────────────────────────────────────
  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = inputValue.trim();
    if (!text || isStreaming) return;
    setInputValue("");

    const userMsg: Message = {
      id: uuidv4(),
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    const assistantMsgId = uuidv4();
    const assistantMsg: Message = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
    };

    // Add both messages immediately
    setMessages((prev) => {
      const next = [...prev, userMsg, assistantMsg];
      persist(next);
      return next;
    });
    setIsStreaming(true);

    // Build the API payload — filter out the welcome placeholder & empty assistant stub
    // We capture the live message list just before sending
    const apiMessages = (() => {
      // read straight from current state via functional closure isn't possible here,
      // so we build from what we know: all previous messages + the new user message
      return [
        ...messages.filter((m) => m.id !== "welcome" && m.content !== ""),
        { role: "user" as const, content: text },
      ].map((m) => ({ role: m.role, content: m.content }));
    })();

    let accumulated = "";

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const res = await fetch(`${apiUrl}/api/chat/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages, sessionId }),
      });

      if (res.status === 429) throw new Error("RATE_LIMIT");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // SSE events are separated by double newline
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? ""; // keep incomplete trailing chunk

        for (const part of parts) {
          for (const line of part.split("\n")) {
            if (!line.startsWith("data: ")) continue;
            const raw = line.slice(6);

            if (raw === "[DONE]") {
              setIsStreaming(false);
              // Persist final state using functional updater to avoid stale closure
              setMessages((prev) => {
                persist(prev);
                return prev;
              });
              break;
            }

            if (raw === "[ERROR]") {
              throw new Error("Stream error from server");
            }

            // Chunks are JSON-encoded strings
            let chunk: string;
            try {
              chunk = JSON.parse(raw) as string;
            } catch {
              chunk = raw; // fallback — treat as plain text
            }

            accumulated += chunk;

            setMessages((prev) => {
              const next = prev.map((m) =>
                m.id === assistantMsgId ? { ...m, content: accumulated } : m
              );
              return next;
            });
          }
        }
      }
    } catch (err: any) {
      console.error("Chat error:", err);
      setIsStreaming(false);
      
      const isRateLimit = err.message === "RATE_LIMIT";
      const errorMessage = isRateLimit 
        ? "⚠️ You are sending messages too fast. Please wait a moment." 
        : "⚠️ Could not reach the assistant. Please check your connection and try again.";

      setMessages((prev) => {
        const next = prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: errorMessage,
              }
            : m
        );
        persist(next);
        return next;
      });
    }
  };

  // ── 7. Enter key ───────────────────────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900/50">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-3">
          <Link
            href={`/assistant/${slug}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-white transition-all shadow-sm"
            title="Back to assistant"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-xl dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50">
            {avatar}
          </span>

          <div>
            <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
              {name}
            </h1>
            <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-500 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Online
            </span>
          </div>
        </div>

        <button
          onClick={handleClear}
          disabled={messages.length <= 1 || isStreaming}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-red-600 hover:border-red-200 disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-red-400 dark:hover:border-red-800 transition-all shadow-sm"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-1 scrollbar-thin">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} assistant={assistant} />
        ))}

        {/* Typing indicator — only when streaming and last message is still empty */}
        {isStreaming && messages.at(-1)?.content === "" && (
          <div className="flex items-center gap-2 px-1 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-base dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50">
              {avatar}
            </span>
            <div className="flex gap-1 px-4 py-3 rounded-2xl rounded-tl-none bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-700/50 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce [animation-delay:0ms]" />
              <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce [animation-delay:150ms]" />
              <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="shrink-0 p-4 border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm"
      >
        <div className="flex items-end gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:focus-within:border-blue-500 dark:focus-within:ring-blue-500/20 transition-all">
          <textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask ${name} anything… (Shift+Enter for newline)`}
            rows={1}
            disabled={isStreaming}
            className="flex-1 resize-none bg-transparent py-1 text-sm text-slate-800 placeholder-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder-slate-500 disabled:opacity-50 scrollbar-none leading-relaxed"
            style={{ minHeight: "24px", maxHeight: "120px" }}
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isStreaming}
            className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-500 active:scale-95 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 transition-all shadow-sm"
          >
            {isStreaming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
        <p className="mt-1.5 text-center text-[10px] text-slate-400 dark:text-slate-500">
          Gemini 2.5 Flash / Groq Fallback · Responses scoped to {name}&apos;s domain only
        </p>
      </form>
    </div>
  );
}
