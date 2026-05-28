"use client";

import { useEffect, useState } from "react";
import Navbar from "../../../components/Navbar";
import {
  LayoutDashboard,
  Sparkles,
  BarChart3,
  Bot,
  PlusCircle,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  MessageSquare,
  Globe,
  Settings,
} from "lucide-react";

interface DailyStat {
  date: string;
  gemini: number;
  groq: number;
}

interface CreatorStats {
  dailyStats: DailyStat[];
  totalMessages: number;
  assistantCount: number;
}

interface Assistant {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  avatar: string;
  model: string;
  messageCount: number;
  redirectClaude?: string;
  redirectChatgpt?: string;
  redirectGemini?: string;
  createdAt: string;
}

export default function CreatorDashboard() {
  const [activeTab, setActiveTab] = useState<"overview" | "assistants" | "create">("overview");
  const [stats, setStats] = useState<CreatorStats | null>(null);
  const [assistants, setAssistants] = useState<Assistant[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [assistantsLoading, setAssistantsLoading] = useState(true);

  // Form State
  const [formSlug, setFormSlug] = useState("");
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("Programming");
  const [formDescription, setFormDescription] = useState("");
  const [formSystemPrompt, setFormSystemPrompt] = useState("");
  const [formAvatar, setFormAvatar] = useState("🤖");
  const [formModel, setFormModel] = useState("gemini-2.5-flash");
  const [formClaude, setFormClaude] = useState("");
  const [formChatgpt, setFormChatgpt] = useState("");
  const [formGemini, setFormGemini] = useState("");

  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [formSuccess, setFormSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  // Fetch metrics & stats
  useEffect(() => {
    async function loadStats() {
      try {
        const res = await fetch(`${apiBaseUrl}/api/creator/stats`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error("Failed to load telemetry stats:", err);
      } finally {
        setStatsLoading(false);
      }
    }

    async function loadAssistants() {
      try {
        const res = await fetch(`${apiBaseUrl}/api/creator/assistants`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setAssistants(data.assistants || []);
        }
      } catch (err) {
        console.error("Failed to load creator assistants:", err);
      } finally {
        setAssistantsLoading(false);
      }
    }

    loadStats();
    loadAssistants();
  }, [apiBaseUrl]);

  // Form submit handler
  const handleCreateAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors([]);
    setFormSuccess(false);
    setSubmitting(true);

    try {
      const res = await fetch(`${apiBaseUrl}/api/creator/assistants`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          slug: formSlug,
          name: formName,
          category: formCategory,
          description: formDescription,
          systemPrompt: formSystemPrompt,
          avatar: formAvatar,
          model: formModel,
          redirectClaude: formClaude || undefined,
          redirectChatgpt: formChatgpt || undefined,
          redirectGemini: formGemini || undefined,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setFormSuccess(true);
        // Reset form
        setFormSlug("");
        setFormName("");
        setFormDescription("");
        setFormSystemPrompt("");
        setFormAvatar("🤖");
        setFormClaude("");
        setFormChatgpt("");
        setFormGemini("");

        // Refresh assistants list
        const assistantsRes = await fetch(`${apiBaseUrl}/api/creator/assistants`, {
          credentials: "include",
        });
        if (assistantsRes.ok) {
          const data = await assistantsRes.json();
          setAssistants(data.assistants || []);
        }

        // Switch to assistants list tab after short delay
        setTimeout(() => {
          setActiveTab("assistants");
          setFormSuccess(false);
        }, 1500);
      } else {
        setFormErrors(data.errors || [data.error || "Failed to create assistant."]);
      }
    } catch (err) {
      setFormErrors(["Network connection failed. Make sure backend is running."]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300 text-slate-800 dark:text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Title Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Creator Dashboard
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Manage your AI assistants and monitor conversation telemetry
            </p>
          </div>

          {/* Tab Pill Selectors */}
          <div className="flex bg-slate-200/60 dark:bg-slate-900 p-1 rounded-xl self-start">
            <button
              onClick={() => setActiveTab("overview")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === "overview"
                  ? "bg-white text-slate-900 dark:bg-slate-800 dark:text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Overview
            </button>
            <button
              onClick={() => setActiveTab("assistants")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === "assistants"
                  ? "bg-white text-slate-900 dark:bg-slate-800 dark:text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              Your Assistants
            </button>
            <button
              onClick={() => setActiveTab("create")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === "create"
                  ? "bg-white text-slate-900 dark:bg-slate-800 dark:text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              New Assistant
            </button>
          </div>
        </div>

        {/* ── TAB 1: OVERVIEW ── */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {/* Quick Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Total Assistants</span>
                  <Bot className="h-5 w-5 text-blue-500" />
                </div>
                <div className="text-3xl font-black text-slate-950 dark:text-white">
                  {statsLoading ? "..." : stats?.assistantCount ?? 0}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Accumulated Messages</span>
                  <MessageSquare className="h-5 w-5 text-violet-500" />
                </div>
                <div className="text-3xl font-black text-slate-950 dark:text-white">
                  {statsLoading ? "..." : stats?.totalMessages ?? 0}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Failover Routing State</span>
                  <Globe className="h-5 w-5 text-emerald-500" />
                </div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Gemini Active <span className="text-emerald-500">● 100%</span>
                  <div className="text-[10px] text-slate-400 mt-1">Automatic failover to Groq on 429 errors</div>
                </div>
              </div>
            </div>

            {/* Provider stats list */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-blue-500" />
                API Provider Telemetry (Last 7 Days)
              </h2>

              {statsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-10 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-lg" />
                  ))}
                </div>
              ) : stats?.dailyStats && stats.dailyStats.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800/80 text-slate-400 font-bold uppercase">
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4 text-right">Gemini Requests (Primary)</th>
                        <th className="py-3 px-4 text-right">Groq Requests (Fallback)</th>
                        <th className="py-3 px-4 text-right">Total Hits</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.dailyStats.map((item) => (
                        <tr key={item.date} className="border-b border-slate-50 dark:border-slate-900/60 hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                          <td className="py-3 px-4 font-semibold">{item.date}</td>
                          <td className="py-3 px-4 text-right text-blue-600 dark:text-blue-400 font-bold">{item.gemini}</td>
                          <td className="py-3 px-4 text-right text-violet-500 font-bold">{item.groq}</td>
                          <td className="py-3 px-4 text-right font-black">{item.gemini + item.groq}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-10 text-slate-400 text-xs">
                  No telemetry logs available yet. Make sure assistants are active.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── TAB 2: YOUR ASSISTANTS ── */}
        {activeTab === "assistants" && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-6">
              Published Custom Assistants
            </h2>

            {assistantsLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-16 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl" />
                ))}
              </div>
            ) : assistants.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {assistants.map((ast) => (
                  <div
                    key={ast.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border border-slate-100 dark:border-slate-800 rounded-2xl hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-2xl dark:bg-slate-800">
                        {ast.avatar}
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-950 dark:text-white flex items-center gap-2">
                          {ast.name}
                          <span className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-500 font-normal">
                            {ast.category}
                          </span>
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{ast.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 self-end sm:self-center">
                      <div className="text-right">
                        <div className="text-xs text-slate-400">Total Chats</div>
                        <div className="text-sm font-bold">{ast.messageCount}</div>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-xs text-slate-400">Model</div>
                        <div className="text-sm font-bold text-blue-500">{ast.model}</div>
                      </div>

                      <div className="flex gap-2">
                        <a
                          href={`/assistant/${ast.slug}`}
                          className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          View Card
                        </a>
                        <a
                          href={`/chat/${ast.slug}`}
                          className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-colors"
                        >
                          Chat
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <span className="text-3xl">🤖</span>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-2">You haven&apos;t built any assistants</h3>
                <p className="text-xs text-slate-400 mt-1">Switch to the &quot;New Assistant&quot; tab to design your first custom AI!</p>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: CREATE ASSISTANT (FORM) ── */}
        {activeTab === "create" && (
          <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 sm:p-12 shadow-sm space-y-6">
            
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Configure Custom Assistant
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Provide custom guidelines, choose configuration targets, and publish directly
              </p>
            </div>

            {formErrors.length > 0 && (
              <div className="flex gap-2.5 p-4 rounded-2xl bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400 border border-red-200/50 dark:border-red-900/30 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <div className="space-y-1">
                  <div className="font-bold">Please correct the following errors:</div>
                  <ul className="list-disc pl-4 space-y-1">
                    {formErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {formSuccess && (
              <div className="flex gap-2.5 p-4 rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-900/30 text-xs">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <div>
                  <div className="font-bold">Success!</div>
                  <div>Your custom assistant has been registered and is now live.</div>
                </div>
              </div>
            )}

            <form onSubmit={handleCreateAssistant} className="space-y-5">
              
              {/* Name & Slug */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Go Mentor"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:focus:border-blue-400 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Slug (URL identifier)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. go-mentor"
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:focus:border-blue-400 transition-all"
                  />
                </div>
              </div>

              {/* Category & Emoji & Model */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-all"
                  >
                    <option value="Programming">Programming</option>
                    <option value="Data">Data</option>
                    <option value="Language">Language</option>
                    <option value="Career">Career</option>
                    <option value="DevOps">DevOps</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Avatar Emoji</label>
                  <input
                    type="text"
                    required
                    placeholder="🤖"
                    maxLength={2}
                    value={formAvatar}
                    onChange={(e) => setFormAvatar(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950 text-center outline-none focus:border-blue-500 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Active Model</label>
                  <select
                    value={formModel}
                    onChange={(e) => setFormModel(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-all"
                  >
                    <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                    <option value="llama-3.1-70b-versatile">Llama 3.1 70B (Groq)</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Description</label>
                <input
                  type="text"
                  required
                  placeholder="Solves Go issues, explains interface structures, and reviews async channels..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-all"
                />
              </div>

              {/* System Prompt */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">System Prompt (Instructions)</label>
                <textarea
                  required
                  rows={5}
                  placeholder="You are Go Mentor, an expert Go channels tutor. Only answer questions related to Golang..."
                  value={formSystemPrompt}
                  onChange={(e) => setFormSystemPrompt(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-all resize-none"
                />
              </div>

              {/* Option A Redirect Buttons */}
              <div className="border-t border-slate-100 dark:border-slate-800/80 pt-4 space-y-4">
                <div className="flex items-center gap-1.5">
                  <Settings className="h-4 w-4 text-slate-400" />
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Option A: Redirect URLs (Optional)</h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400">Claude Redirect Link</label>
                    <input
                      type="url"
                      placeholder="https://claude.ai/new?q=..."
                      value={formClaude}
                      onChange={(e) => setFormClaude(e.target.value)}
                      className="w-full text-[11px] rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-blue-500 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400">ChatGPT Redirect Link</label>
                    <input
                      type="url"
                      placeholder="https://chatgpt.com/?q=..."
                      value={formChatgpt}
                      onChange={(e) => setFormChatgpt(e.target.value)}
                      className="w-full text-[11px] rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-blue-500 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400">Gemini Redirect Link</label>
                    <input
                      type="url"
                      placeholder="https://gemini.google.com/app"
                      value={formGemini}
                      onChange={(e) => setFormGemini(e.target.value)}
                      className="w-full text-[11px] rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-blue-500 transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-6 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 transition-all text-center text-xs shadow-md shadow-blue-500/10 cursor-pointer"
              >
                {submitting ? "Publishing assistant..." : "Publish Custom Assistant"}
              </button>

            </form>

          </div>
        )}

      </main>
    </div>
  );
}
