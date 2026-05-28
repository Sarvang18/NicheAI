"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { fetchAssistantAnalytics, fetchCreatorAssistant } from "../../../../../lib/api";
import { Assistant } from "../../../../../types";
import { formatCompactNumber } from "../../../../../lib/formatters";
import { BarChart3, ArrowLeft, MessageSquare, Clock, Loader2 } from "lucide-react";

interface AnalyticsData {
  slug: string;
  days: number;
  data: { date: string; messageCount: number; avgResponseTimeMs: number }[];
  summary: { totalMessages: number; avgResponseTime: number };
}

export default function AssistantAnalyticsPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [assistant, setAssistant] = useState<Assistant | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(7);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    Promise.all([
      fetchCreatorAssistant(slug),
      fetchAssistantAnalytics(slug, days),
    ])
      .then(([a, d]) => {
        setAssistant(a);
        setAnalytics(d);
      })
      .finally(() => setLoading(false));
  }, [slug, days]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
      </div>
    );
  }

  if (!assistant) {
    return (
      <div className="text-center py-20">
        <span className="text-3xl block mb-2">😵</span>
        <h2 className="text-sm font-bold">Assistant not found</h2>
      </div>
    );
  }

  const chartData = analytics?.data || [];
  const maxMsgs = Math.max(...chartData.map((d) => d.messageCount), 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/assistants" className="p-2 rounded-lg hover:bg-slate-800 transition-all">
          <ArrowLeft className="h-4 w-4 text-slate-400" />
        </Link>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-xl">{assistant.avatar}</span>
          <div>
            <h1 className="text-xl font-black tracking-tight">{assistant.name} — Analytics</h1>
            <p className="text-xs text-slate-500">/{assistant.slug}</p>
          </div>
        </div>
      </div>

      {/* Time Range */}
      <div className="flex gap-2">
        {[7, 14, 30].map((d) => (
          <button key={d} onClick={() => setDays(d)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${days === d ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"}`}>
            {d}d
          </button>
        ))}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900/80 border border-slate-800/60 rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-blue-500/10 p-3 rounded-xl">
            <MessageSquare className="h-5 w-5 text-blue-400" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Messages ({days}d)</div>
            <div className="text-2xl font-black">{formatCompactNumber(analytics?.summary?.totalMessages || 0)}</div>
          </div>
        </div>
        <div className="bg-slate-900/80 border border-slate-800/60 rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-violet-500/10 p-3 rounded-xl">
            <Clock className="h-5 w-5 text-violet-400" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Avg Response Time</div>
            <div className="text-2xl font-black">{analytics?.summary?.avgResponseTime || 0}<span className="text-sm text-slate-500 ml-1">ms</span></div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-slate-900/80 border border-slate-800/60 rounded-2xl p-6">
        <h2 className="text-sm font-bold mb-5 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-blue-400" />
          Messages per Day
        </h2>
        {chartData.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-500">
            No analytics data yet. Send messages to start tracking.
          </div>
        ) : (
          <div className="flex items-end gap-2 h-40">
            {chartData.map((d) => {
              const height = d.messageCount > 0 ? Math.max((d.messageCount / maxMsgs) * 100, 8) : 4;
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-slate-500 font-bold">{d.messageCount}</span>
                  <div className="w-full flex flex-col justify-end" style={{ height: '120px' }}>
                    <div
                      className="w-full bg-gradient-to-t from-blue-600 to-blue-400 rounded-t transition-all"
                      style={{ height: `${height}%`, minHeight: '2px' }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-600">{d.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Data Table */}
      {chartData.length > 0 && (
        <div className="bg-slate-900/80 border border-slate-800/60 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-3 gap-4 px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-800/60">
            <div>Date</div>
            <div className="text-right">Messages</div>
            <div className="text-right">Avg Response (ms)</div>
          </div>
          {chartData.map((d) => (
            <div key={d.date} className="grid grid-cols-3 gap-4 px-5 py-3 border-b border-slate-800/30 text-xs">
              <div className="font-semibold">{d.date}</div>
              <div className="text-right font-bold text-blue-400">{d.messageCount}</div>
              <div className="text-right text-slate-400">{d.avgResponseTimeMs || "—"}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
