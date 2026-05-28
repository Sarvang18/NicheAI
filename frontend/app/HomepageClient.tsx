"use client";

import { useState, useEffect, useRef } from "react";
import { Assistant } from "../types";
import { fetchAssistants } from "../lib/api";
import AssistantCard from "../components/AssistantCard";
import Navbar from "../components/Navbar";
import { Search, Compass } from "lucide-react";

interface HomepageClientProps {
  initialAssistants: Assistant[];
  initialCategories: string[];
  initialTotal: number;
}

export default function HomepageClient({
  initialAssistants,
  initialCategories,
  initialTotal,
}: HomepageClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [assistants, setAssistants] = useState<Assistant[]>(initialAssistants);
  const [categories] = useState<string[]>(["All", ...initialCategories]);
  const [loading, setLoading] = useState(false);

  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);
  const isFirstMount = useRef(true);

  // Trigger search or category filter updates with debouncing
  useEffect(() => {
    // Avoid double fetching on first mount since server already fetched initial data
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    setLoading(true);

    debounceTimeout.current = setTimeout(async () => {
      try {
        const categoryParam = selectedCategory === "All" ? undefined : selectedCategory;
        const searchParam = searchQuery.trim() || undefined;

        const data = await fetchAssistants({
          category: categoryParam,
          search: searchParam,
        });

        setAssistants(data.assistants);
      } catch (err) {
        console.error("Failed to load filtered assistants:", err);
      } finally {
        setLoading(false);
      }
    }, 300); // 300ms debounce

    return () => {
      if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    };
  }, [searchQuery, selectedCategory]);

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300 text-slate-800 dark:text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        
        {/* 1. Hero Section */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 mb-4 border border-blue-200/50 dark:border-blue-500/20 shadow-sm">
            <Compass className="h-3.5 w-3.5" />
            <span>Niche Assistants Directory</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:leading-[1.1] leading-tight">
            Find your <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-violet-400">AI assistant</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-500 dark:text-slate-400 leading-relaxed">
            Highly specialized, database-backed AI assistants for programming, databases, career preparation, and language learning.
          </p>
        </div>

        {/* 2. Controls Section (Search + Category Filter) */}
        <div className="mb-10 space-y-6">
          {/* Search Box */}
          <div className="relative max-w-xl mx-auto rounded-2xl shadow-sm">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 dark:text-slate-500">
              <Search className="h-5 w-5" />
            </div>
            <input
              type="text"
              placeholder="Search by name, expertise, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-white dark:placeholder-slate-500 dark:focus:border-blue-400 dark:focus:ring-blue-400 transition-all"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {categories.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold tracking-wide transition-all shadow-sm ${
                    isActive
                      ? "bg-blue-600 text-white dark:bg-blue-600 dark:text-white scale-105"
                      : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 dark:hover:text-white dark:hover:border-slate-700"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Loading skeleton or dynamic grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-white border border-slate-100 dark:bg-slate-900/50 dark:border-slate-800/80 animate-pulse p-6 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-slate-200 dark:bg-slate-800" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-full bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3.5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : assistants.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 animate-fade-in">
            {assistants.map((assistant) => (
              <AssistantCard key={assistant.slug} assistant={assistant} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl mx-auto bg-white/50 dark:bg-slate-900/20 shadow-inner">
            <span className="text-4xl block mb-3">🔍</span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">No assistants found</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try adjusting your keyword search or choose a different category pill.
            </p>
            <button
              onClick={handleClearFilters}
              className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 transition-colors shadow-sm"
            >
              Clear Filters
            </button>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/50 bg-white/40 dark:border-slate-800/50 dark:bg-slate-950/20 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
        <p>© 2026 NicheAI Platform. All rights reserved. Built using Next.js 14, Express, and Gemini.</p>
      </footer>
    </div>
  );
}
