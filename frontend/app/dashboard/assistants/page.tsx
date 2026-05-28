"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchCreatorAssistants, publishAssistant, unpublishAssistant, deleteAssistant } from "../../../lib/api";
import { Assistant } from "../../../types";
import { formatCompactNumber, formatDate } from "../../../lib/formatters";
import { PlusCircle, MoreVertical, Eye, Trash2, Pencil, Globe, GlobeLock, BarChart3 } from "lucide-react";

export default function AssistantsListPage() {
  const [assistants, setAssistants] = useState<Assistant[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  const loadAssistants = () => {
    setLoading(true);
    fetchCreatorAssistants()
      .then(setAssistants)
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadAssistants(); }, []);

  const handlePublish = async (slug: string) => {
    await publishAssistant(slug);
    loadAssistants();
    setMenuOpen(null);
  };

  const handleUnpublish = async (slug: string) => {
    await unpublishAssistant(slug);
    loadAssistants();
    setMenuOpen(null);
  };

  const handleDelete = async (slug: string) => {
    if (!confirm("Are you sure you want to delete this assistant?")) return;
    await deleteAssistant(slug);
    loadAssistants();
    setMenuOpen(null);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Your Assistants</h1>
          <p className="text-xs text-slate-500 mt-1">{assistants.length} assistant{assistants.length !== 1 ? "s" : ""}</p>
        </div>
        <Link
          href="/dashboard/assistants/new"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-lg shadow-blue-500/20"
        >
          <PlusCircle className="h-4 w-4" /> New Assistant
        </Link>
      </div>

      {assistants.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-slate-800 rounded-2xl bg-slate-900/40">
          <span className="text-4xl block mb-3">🤖</span>
          <h3 className="text-sm font-bold">No assistants yet</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">Create your first custom AI assistant</p>
          <Link
            href="/dashboard/assistants/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
          >
            <PlusCircle className="h-3.5 w-3.5" /> Get Started
          </Link>
        </div>
      ) : (
        <div className="bg-slate-900/80 border border-slate-800/60 rounded-2xl">
          {/* Table Header */}
          <div className="grid grid-cols-12 gap-4 px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-800/60">
            <div className="col-span-4">Assistant</div>
            <div className="col-span-2">Category</div>
            <div className="col-span-1 text-right">Messages</div>
            <div className="col-span-1 text-right">Views</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-2 text-right">Actions</div>
          </div>

          {/* Rows */}
          {assistants.map((a) => (
            <div
              key={a.slug}
              className="grid grid-cols-12 gap-4 px-5 py-4 items-center border-b border-slate-800/30 hover:bg-slate-800/20 transition-all"
            >
              <div className="col-span-4 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-xl shrink-0">{a.avatar}</span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate">{a.name}</h3>
                  <p className="text-[11px] text-slate-500 truncate">{a.description}</p>
                </div>
              </div>
              <div className="col-span-2">
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">{a.category}</span>
              </div>
              <div className="col-span-1 text-right text-sm font-bold">{formatCompactNumber(a.messageCount || 0)}</div>
              <div className="col-span-1 text-right text-sm font-bold text-slate-400">{formatCompactNumber(a.viewCount || 0)}</div>
              <div className="col-span-2">
                {a.isDraft ? (
                  <span className="text-[10px] px-2 py-1 rounded-full bg-amber-500/10 text-amber-400 font-bold">Draft</span>
                ) : a.isPublished ? (
                  <span className="text-[10px] px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-bold">● Live</span>
                ) : (
                  <span className="text-[10px] px-2 py-1 rounded-full bg-slate-500/10 text-slate-400 font-bold">Unpublished</span>
                )}
              </div>
              <div className="col-span-2 flex items-center justify-end gap-1 relative">
                <Link href={`/dashboard/assistants/${a.slug}`} className="p-2 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-white transition-all" title="Edit">
                  <Pencil className="h-3.5 w-3.5" />
                </Link>
                <Link href={`/assistant/${a.slug}`} className="p-2 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-white transition-all" title="Preview">
                  <Eye className="h-3.5 w-3.5" />
                </Link>
                <button
                  onClick={() => setMenuOpen(menuOpen === a.slug ? null : a.slug)}
                  className="p-2 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-white transition-all"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
                {menuOpen === a.slug && (
                  <div className="absolute right-0 top-10 z-50 w-44 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl shadow-black/40 py-1 animate-scale">
                    {a.isDraft || !a.isPublished ? (
                      <button onClick={() => handlePublish(a.slug)} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 transition-colors">
                        <Globe className="h-3.5 w-3.5 text-emerald-400" /> Publish
                      </button>
                    ) : (
                      <button onClick={() => handleUnpublish(a.slug)} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 transition-colors">
                        <GlobeLock className="h-3.5 w-3.5 text-amber-400" /> Unpublish
                      </button>
                    )}
                    <Link href={`/dashboard/assistants/${a.slug}/analytics`} className="flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 transition-colors">
                      <BarChart3 className="h-3.5 w-3.5 text-blue-400" /> Analytics
                    </Link>
                    <button onClick={() => handleDelete(a.slug)} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-slate-800 transition-colors">
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
