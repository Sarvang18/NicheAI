"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "../../../components/Navbar";
import { fetchAssistants, fetchCategories } from "../../../lib/api";
import { Assistant } from "../../../types";
import { formatCompactNumber } from "../../../lib/formatters";
import { useInfiniteScroll } from "../../../hooks/useInfiniteScroll";
import { ArrowLeft, MessageSquare, Eye, ChevronRight, Loader2 } from "lucide-react";

export default function CategoryBrowsePage() {
  const params = useParams();
  const category = decodeURIComponent(params.category as string);

  const [assistants, setAssistants] = useState<Assistant[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);

  const PAGE_SIZE = 18;

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchAssistants({ category, limit: PAGE_SIZE }),
      fetchCategories(),
    ]).then(([data, cats]) => {
      setAssistants(data.assistants);
      setTotal(data.total);
      setHasMore(data.hasMore);
      setCategories(cats);
    }).finally(() => setLoading(false));
  }, [category]);

  const loadMore = useCallback(async () => {
    const data = await fetchAssistants({
      category,
      limit: PAGE_SIZE,
      offset: assistants.length,
    });
    setAssistants((prev) => [...prev, ...data.assistants]);
    setHasMore(data.hasMore);
  }, [category, assistants.length]);

  const { sentinelRef, loading: scrollLoading } = useInfiniteScroll(loadMore, hasMore);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-6 text-xs text-slate-500">
          <Link href="/browse" className="hover:text-blue-400 transition-colors flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" /> Browse
          </Link>
          <span>/</span>
          <span className="text-slate-300 font-semibold">{category}</span>
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-black tracking-tight">{category}</h1>
          <p className="text-sm text-slate-400 mt-1">
            {total} assistant{total !== 1 ? "s" : ""} in this category
          </p>
        </div>

        {/* Category sidebar pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          <Link
            href="/browse"
            className="px-3 py-1.5 rounded-full text-xs font-bold bg-slate-800 text-slate-400 hover:text-white transition-all"
          >
            All
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/browse/${encodeURIComponent(cat)}`}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${cat === category ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"}`}
            >
              {cat}
            </Link>
          ))}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-48 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse" />
            ))}
          </div>
        ) : assistants.length === 0 ? (
          <div className="text-center py-20">
            <span className="text-3xl block mb-2">🔍</span>
            <h3 className="text-sm font-bold">No assistants in this category yet</h3>
            <p className="text-xs text-slate-500 mt-1">Check back later or browse other categories</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {assistants.map((a) => (
                <Link
                  key={a.slug}
                  href={`/assistant/${a.slug}`}
                  className="group block bg-slate-900/80 border border-slate-800/60 rounded-2xl p-5 hover:border-blue-500/40 transition-all hover:shadow-lg hover:shadow-blue-500/5"
                >
                  <div className="flex items-start justify-between mb-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-2xl group-hover:scale-110 transition-transform">
                      {a.avatar}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold group-hover:text-blue-400 transition-colors mb-1">{a.name}</h3>
                  <p className="text-xs text-slate-400 line-clamp-2 mb-4">{a.description}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-3 border-t border-slate-800/60">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" /> {formatCompactNumber(a.messageCount || 0)}</span>
                      <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {formatCompactNumber(a.viewCount || 0)}</span>
                    </div>
                    <span className="text-blue-400 font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                      Chat <ChevronRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Infinite scroll sentinel */}
            <div ref={sentinelRef} className="h-10 flex items-center justify-center mt-4">
              {scrollLoading && <Loader2 className="h-5 w-5 animate-spin text-blue-400" />}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
