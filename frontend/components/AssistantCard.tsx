"use client";

import Link from "next/link";
import { Assistant } from "../types";
import { ArrowRight, MessageSquare, Eye, Sparkles } from "lucide-react";
import { getCategoryStyles } from "../lib/assistants";
import { formatCompactNumber } from "../lib/formatters";

export default function AssistantCard({ assistant }: { assistant: Assistant }) {
  const { name, category, description, avatar, slug } = assistant;
  const badgeColor = getCategoryStyles(category);

  return (
    <Link href={`/assistant/${slug}`} className="group block h-full">
      <div className={`flex h-full flex-col justify-between rounded-2xl border p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/30 hover:shadow-md dark:hover:border-blue-400/30 dark:hover:shadow-blue-950/20 ${assistant.isFeatured ? "border-amber-500/20 bg-gradient-to-br from-white to-amber-50/30 dark:from-slate-900/60 dark:to-amber-950/10 dark:border-amber-500/15" : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60"}`}>
        <div>
          {/* Avatar and Category Badge */}
          <div className="flex items-center justify-between mb-4">
            <div className="relative">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-2xl dark:bg-slate-800 transition-colors group-hover:scale-110 duration-300">
                {avatar}
              </span>
              {assistant.isFeatured && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 shadow-sm">
                  <Sparkles className="h-2.5 w-2.5 text-white" />
                </span>
              )}
            </div>
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${badgeColor}`}>
              {category}
            </span>
          </div>

          {/* Name & Description */}
          <h3 className="text-lg font-bold text-slate-900 dark:text-white transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400">
            {name}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
            {description}
          </p>
        </div>

        {/* Stats & Action */}
        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800/80">
          <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-500">
            <span className="flex items-center gap-1" title="Messages">
              <MessageSquare className="h-3 w-3" />
              {formatCompactNumber(assistant.messageCount || 0)}
            </span>
            <span className="flex items-center gap-1" title="Views">
              <Eye className="h-3 w-3" />
              {formatCompactNumber(assistant.viewCount || 0)}
            </span>
          </div>
          <span className="flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 opacity-80 group-hover:opacity-100 group-hover:gap-2 transition-all">
            Chat Now
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
