"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Message, Assistant } from "../types";
import { Check, Copy } from "lucide-react";

interface MessageBubbleProps {
  message: Message;
  assistant: Assistant;
}

// Copy Code Button
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available in some envs
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 rounded-md border border-slate-600/50 bg-slate-700/60 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-600 hover:text-white transition-all duration-150"
      title="Copy code"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-green-400" />
          <span className="text-green-400">Copied!</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

// Cast away problematic type mismatch with react-syntax-highlighter
const HL = SyntaxHighlighter as unknown as React.FC<{
  style: object;
  language: string;
  PreTag: string;
  customStyle: object;
  children: string;
}>;

export default function MessageBubble({ message, assistant }: MessageBubbleProps) {
  const isUser = message.role === "user";

  const formattedTime = new Date(message.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className={`flex w-full items-start gap-3 py-2 group ${
        isUser ? "flex-row-reverse" : "flex-row"
      }`}
    >
      {/* Avatar */}
      {!isUser ? (
        <span className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-xl bg-slate-100 text-base border border-slate-200/50 dark:bg-slate-800 dark:border-slate-700/50 shadow-sm mt-1">
          {assistant.avatar}
        </span>
      ) : (
        <span className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white shadow-sm shadow-blue-500/20 mt-1">
          U
        </span>
      )}

      {/* Bubble */}
      <div className="flex flex-col max-w-[84%] sm:max-w-[74%] gap-1">
        <div
          className={`relative rounded-2xl px-4 py-3 shadow-sm ${
            isUser
              ? "rounded-tr-none bg-blue-600 text-white"
              : "rounded-tl-none bg-white text-slate-900 border border-slate-200/60 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700/50"
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {message.content}
            </p>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none leading-relaxed text-slate-800 dark:text-slate-100 prose-p:my-1.5 prose-headings:mt-3 prose-headings:mb-1.5 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5 prose-pre:my-0 prose-pre:p-0 prose-pre:bg-transparent prose-code:before:content-none prose-code:after:content-none">
              <ReactMarkdown
                components={{
                  // Block code with syntax highlighting
                  code(props) {
                    const { className, children } = props;
                    const match = /language-(\w+)/.exec(className || "");
                    const codeText = String(children).replace(/\n$/, "");

                    if (match) {
                      return (
                        <div className="my-3 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm not-prose">
                          <div className="flex items-center justify-between bg-slate-800 px-4 py-1.5 border-b border-slate-700">
                            <span className="text-[10px] font-mono tracking-widest uppercase text-slate-400">
                              {match[1]}
                            </span>
                            <CopyButton text={codeText} />
                          </div>
                          <HL
                            style={vscDarkPlus as object}
                            language={match[1]}
                            PreTag="div"
                            customStyle={{
                              margin: 0,
                              padding: "1rem",
                              fontSize: "12.5px",
                              lineHeight: "1.6",
                              background: "#1e1e1e",
                              borderRadius: 0,
                            }}
                          >
                            {codeText}
                          </HL>
                        </div>
                      );
                    }

                    // Inline code
                    return (
                      <code className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[12px] font-mono text-pink-600 dark:text-pink-400 font-medium">
                        {children}
                      </code>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Timestamp — visible on group hover */}
        <span
          className={`text-[10px] font-medium text-slate-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity duration-200 px-1 ${
            isUser ? "text-right" : "text-left"
          }`}
        >
          {formattedTime}
        </span>
      </div>
    </div>
  );
}
