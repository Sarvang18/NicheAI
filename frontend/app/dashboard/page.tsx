"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchDashboard, fetchCreatorAssistants } from "../../lib/api";
import { DashboardData, Assistant } from "../../types";
import { formatCompactNumber } from "../../lib/formatters";
import {
  Bot, MessageSquare, Eye, TrendingUp, PlusCircle, ArrowRight, BarChart3, ChevronRight
} from "lucide-react";

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [assistants, setAssistants] = useState<Assistant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchDashboard(), fetchCreatorAssistants()])
      .then(([d, a]) => {
        setData(d);
        setAssistants(a);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse" />
      </div>
    );
  }

  const stats = [
    { label: "Total Assistants", value: data?.assistantCount ?? 0, icon: Bot, color: "text-blue-400", bg: "bg-blue-500/10" },
    { label: "Total Messages", value: data?.totalMessages ?? 0, icon: MessageSquare, color: "text-violet-400", bg: "bg-violet-500/10" },
    { label: "Total Views", value: data?.totalViews ?? 0, icon: Eye, color: "text-emerald-400", bg: "bg-emerald-500/10" },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">Monitor your assistants and conversation telemetry</p>
        </div>
        <Link
          href="/dashboard/assistants/new"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30"
        >
          <PlusCircle className="h-4 w-4" />
          New Assistant
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-slate-900/80 border border-slate-800/60 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{s.label}</span>
              <div className={`${s.bg} p-2 rounded-lg`}>
                <s.icon className={`h-4 w-4 ${s.color}`} />
              </div>
            </div>
            <div className="text-3xl font-black">{formatCompactNumber(s.value)}</div>
          </div>
        ))}
      </div>

      {/* Provider Telemetry */}
      {data?.dailyStats && data.dailyStats.length > 0 && (
        <div className="bg-slate-900/80 border border-slate-800/60 rounded-2xl p-6">
          <h2 className="text-sm font-bold mb-5 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-blue-400" />
            API Provider Telemetry (Last 7 Days)
          </h2>
          {/* Simple bar chart */}
          <div className="flex items-end gap-2 h-32">
            {data.dailyStats.map((d) => {
              const total = d.gemini + d.groq;
              const maxVal = Math.max(...data.dailyStats.map((s) => s.gemini + s.groq), 1);
              const height = total > 0 ? Math.max((total / maxVal) * 100, 8) : 4;
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-slate-500 font-bold">{total}</span>
                  <div className="w-full flex flex-col justify-end" style={{ height: '100px' }}>
                    {d.groq > 0 && (
                      <div
                        className="w-full bg-violet-500/60 rounded-t"
                        style={{ height: `${(d.groq / maxVal) * 100}%`, minHeight: '2px' }}
                      />
                    )}
                    <div
                      className="w-full bg-blue-500 rounded-t"
                      style={{ height: `${(d.gemini / maxVal) * 100}%`, minHeight: d.gemini > 0 ? '2px' : '0' }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-600">{d.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 mt-3 text-[10px] text-slate-500">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-500" /> Gemini</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-violet-500/60" /> Groq (fallback)</span>
          </div>
        </div>
      )}

      {/* Recent Assistants */}
      <div className="bg-slate-900/80 border border-slate-800/60 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Bot className="h-4 w-4 text-blue-400" />
            Your Assistants
          </h2>
          <Link href="/dashboard/assistants" className="text-[11px] text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        {assistants.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-800 rounded-2xl">
            <span className="text-3xl block mb-2">🤖</span>
            <h3 className="text-sm font-bold">No assistants yet</h3>
            <p className="text-xs text-slate-500 mt-1">Create your first AI assistant to get started</p>
            <Link
              href="/dashboard/assistants/new"
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all"
            >
              <PlusCircle className="h-3.5 w-3.5" /> Create Assistant
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {assistants.slice(0, 5).map((a) => (
              <Link
                key={a.slug}
                href={`/dashboard/assistants/${a.slug}`}
                className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-800/50 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-xl">{a.avatar}</span>
                  <div>
                    <h3 className="text-sm font-bold group-hover:text-blue-400 transition-colors">{a.name}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">{a.category}</span>
                      {a.isDraft && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-bold">Draft</span>}
                      {a.isPublished && !a.isDraft && <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold">Live</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span>{formatCompactNumber(a.messageCount || 0)} msgs</span>
                  <ChevronRight className="h-4 w-4 text-slate-700 group-hover:text-slate-400 transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
