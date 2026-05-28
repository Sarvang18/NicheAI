"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import { fetchAssistants, fetchFeaturedAssistants, fetchTrendingAssistants, fetchNewestAssistants } from "../../lib/api";
import { Assistant } from "../../types";
import { formatCompactNumber } from "../../lib/formatters";
import { getCategoryStyles } from "../../lib/assistants";
import { Search, TrendingUp, Sparkles, Clock, Filter, MessageSquare, Eye, ChevronRight, X } from "lucide-react";

export default function BrowsePage() {
  const [assistants, setAssistants] = useState<Assistant[]>([]);
  const [featured, setFeatured] = useState<Assistant[]>([]);
  const [trending, setTrending] = useState<Assistant[]>([]);
  const [newest, setNewest] = useState<Assistant[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // Initial load
  useEffect(() => {
    Promise.all([
      fetchAssistants({ limit: 50 }),
      fetchFeaturedAssistants(),
      fetchTrendingAssistants(),
      fetchNewestAssistants(),
    ]).then(([main, feat, trend, newA]) => {
      setAssistants(main.assistants);
      setTotal(main.total);
      setCategories(main.categories);
      setFeatured(feat);
      setTrending(trend);
      setNewest(newA);
    }).finally(() => setLoading(false));
  }, []);

  // Filter on search or category change
  useEffect(() => {
    if (!search && !selectedCategory) return;
    setLoading(true);
    fetchAssistants({ search, category: selectedCategory, limit: 50 })
      .then((data) => {
        setAssistants(data.assistants);
        setTotal(data.total);
      })
      .finally(() => setLoading(false));
  }, [search, selectedCategory]);

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setLoading(true);
    fetchAssistants({ limit: 50 }).then((data) => {
      setAssistants(data.assistants);
      setTotal(data.total);
    }).finally(() => setLoading(false));
  };

  const isFiltered = search || selectedCategory;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero */}
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-black tracking-tight">
            Browse AI Assistants
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-xl mx-auto">
            Discover specialized AI assistants crafted by creators for programming, data, career, and more.
          </p>
        </div>

        {/* Search + Category Filters */}
        <div className="space-y-4 mb-8">
          {/* Search Bar */}
          <div className="relative max-w-xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search assistants by name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-10 py-3 rounded-2xl border border-slate-800 bg-slate-900/60 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder-slate-600"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-slate-800">
                <X className="h-3.5 w-3.5 text-slate-500" />
              </button>
            )}
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={clearFilters}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${!selectedCategory ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"}`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(selectedCategory === cat ? "" : cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${selectedCategory === cat ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"}`}
              >
                {cat}
              </button>
            ))}
          </div>

          {isFiltered && (
            <div className="text-center">
              <span className="text-xs text-slate-500">{total} result{total !== 1 ? "s" : ""}</span>
              <button onClick={clearFilters} className="text-xs text-blue-400 hover:text-blue-300 ml-2 font-semibold">Clear filters</button>
            </div>
          )}
        </div>

        {/* Featured Row */}
        {!isFiltered && featured.length > 0 && (
          <section className="mb-10">
            <h2 className="text-sm font-bold mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" /> Featured
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {featured.slice(0, 3).map((a) => (
                <AssistantGridCard key={a.slug} assistant={a} featured />
              ))}
            </div>
          </section>
        )}

        {/* Trending Row */}
        {!isFiltered && trending.length > 0 && (
          <section className="mb-10">
            <h2 className="text-sm font-bold mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-400" /> Trending
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {trending.slice(0, 6).map((a) => (
                <AssistantGridCard key={a.slug} assistant={a} />
              ))}
            </div>
          </section>
        )}

        {/* Newest Row */}
        {!isFiltered && newest.length > 0 && (
          <section className="mb-10">
            <h2 className="text-sm font-bold mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-400" /> Newest
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {newest.slice(0, 6).map((a) => (
                <AssistantGridCard key={a.slug} assistant={a} />
              ))}
            </div>
          </section>
        )}

        {/* Main Grid (Search/Filter results or All) */}
        {isFiltered && (
          <section>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-48 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse" />
                ))}
              </div>
            ) : assistants.length === 0 ? (
              <div className="text-center py-20">
                <span className="text-3xl block mb-2">🔍</span>
                <h3 className="text-sm font-bold">No assistants found</h3>
                <p className="text-xs text-slate-500 mt-1">Try different search terms or clear filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {assistants.map((a) => (
                  <AssistantGridCard key={a.slug} assistant={a} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function AssistantGridCard({ assistant: a, featured = false }: { assistant: Assistant; featured?: boolean }) {
  return (
    <Link
      href={`/assistant/${a.slug}`}
      className={`group block bg-slate-900/80 border rounded-2xl p-5 hover:border-blue-500/40 transition-all hover:shadow-lg hover:shadow-blue-500/5 ${featured ? "border-amber-500/20 bg-gradient-to-br from-slate-900 to-amber-950/10" : "border-slate-800/60"}`}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-2xl group-hover:scale-110 transition-transform">{a.avatar}</span>
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${getCategoryStyles(a.category)}`}>{a.category}</span>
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
  );
}
