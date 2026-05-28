"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSlugAvailability } from "@/hooks/useSlugAvailability";
import { createAssistant, updateAssistant } from "@/lib/api";
import { Assistant } from "@/types";
import {
  Save, Globe, AlertCircle, CheckCircle2, Loader2, Eye, Send, Bot, Settings, ChevronDown, ChevronUp
} from "lucide-react";

interface Props {
  mode: "create" | "edit";
  initial?: Assistant | null;
}

const CATEGORIES = ["Programming", "Data", "Language", "Career", "DevOps", "Design", "Writing", "Science"];
const MODELS = [
  { value: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
  { value: "llama-3.3-70b-versatile", label: "Llama 3.3 70B (Groq)" },
];

export default function AssistantBuilder({ mode, initial }: Props) {
  const router = useRouter();

  const [slug, setSlug] = useState(initial?.slug || "");
  const [name, setName] = useState(initial?.name || "");
  const [category, setCategory] = useState(initial?.category || "Programming");
  const [description, setDescription] = useState(initial?.description || "");
  const [systemPrompt, setSystemPrompt] = useState(initial?.systemPrompt || "");
  const [avatar, setAvatar] = useState(initial?.avatar || "🤖");
  const [model, setModel] = useState(initial?.model || "gemini-1.5-flash");
  const [redirectClaude, setRedirectClaude] = useState(initial?.redirectUrls?.claude || "");
  const [redirectChatgpt, setRedirectChatgpt] = useState(initial?.redirectUrls?.chatgpt || "");
  const [redirectGemini, setRedirectGemini] = useState(initial?.redirectUrls?.gemini || "");

  const [showRedirects, setShowRedirects] = useState(false);
  const [errors, setErrors] = useState<any[]>([]);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [previewMsg, setPreviewMsg] = useState("");

  const { result: slugResult, checking: slugChecking } = useSlugAvailability(mode === "create" ? slug : "");

  // Auto-generate slug from name
  useEffect(() => {
    if (mode === "create" && name && !slug) {
      setSlug(
        name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60)
      );
    }
  }, [name, mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setSuccess(false);
    setSubmitting(true);

    try {
      const body: Record<string, any> = {
        name, category, description, systemPrompt, avatar, model,
        redirectClaude: redirectClaude || undefined,
        redirectChatgpt: redirectChatgpt || undefined,
        redirectGemini: redirectGemini || undefined,
      };

      let result;
      if (mode === "create") {
        body.slug = slug;
        result = await createAssistant(body);
      } else {
        result = await updateAssistant(initial!.slug, body);
      }

      if (result.success) {
        setSuccess(true);
        if (mode === "create") {
          setTimeout(() => router.push("/dashboard/assistants"), 1200);
        }
      } else {
        setErrors(result.errors || [{ message: "Something went wrong" }]);
      }
    } catch {
      setErrors([{ message: "Network error. Check backend is running." }]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Form Panel */}
      <div className="lg:col-span-3 space-y-6">
        <div>
          <h1 className="text-2xl font-black tracking-tight">
            {mode === "create" ? "Create New Assistant" : `Edit: ${initial?.name}`}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {mode === "create" ? "Configure your AI assistant and publish it to the directory" : "Update your assistant's configuration"}
          </p>
        </div>

        {errors.length > 0 && (
          <div className="flex gap-2.5 p-4 rounded-2xl bg-red-950/30 border border-red-900/30 text-xs text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              {errors.map((e, i) => <div key={i}>{e.message || e.field + ": " + e.message}</div>)}
            </div>
          </div>
        )}

        {success && (
          <div className="flex gap-2.5 p-4 rounded-2xl bg-emerald-950/30 border border-emerald-900/30 text-xs text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{mode === "create" ? "Assistant created! Redirecting..." : "Changes saved successfully!"}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name & Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400">Name</label>
              <input
                type="text" required placeholder="e.g. Go Mentor" value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-sm rounded-xl border border-slate-800 bg-slate-900/60 p-3 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder-slate-600"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400">Slug (URL)</label>
              <div className="relative">
                <input
                  type="text" required placeholder="go-mentor" value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                  disabled={mode === "edit"}
                  className="w-full text-sm rounded-xl border border-slate-800 bg-slate-900/60 p-3 pr-10 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder-slate-600 disabled:opacity-50"
                />
                {mode === "create" && slug.length >= 2 && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {slugChecking ? (
                      <Loader2 className="h-4 w-4 text-slate-500 animate-spin" />
                    ) : slugResult?.available ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : slugResult && !slugResult.available ? (
                      <AlertCircle className="h-4 w-4 text-red-400" />
                    ) : null}
                  </div>
                )}
              </div>
              {mode === "create" && slugResult && !slugResult.available && slugResult.suggestions && (
                <div className="text-[10px] text-slate-500">
                  Try: {slugResult.suggestions.map((s, i) => (
                    <button key={i} type="button" onClick={() => setSlug(s)} className="text-blue-400 hover:underline mx-1">{s}</button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Category, Avatar, Model */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}
                className="w-full text-sm rounded-xl border border-slate-800 bg-slate-900/60 p-3 outline-none focus:border-blue-500 transition-all">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400">Avatar Emoji</label>
              <input type="text" value={avatar} onChange={(e) => setAvatar(e.target.value)} maxLength={4}
                className="w-full text-sm rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-center text-2xl outline-none focus:border-blue-500 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400">Model</label>
              <select value={model} onChange={(e) => setModel(e.target.value)}
                className="w-full text-sm rounded-xl border border-slate-800 bg-slate-900/60 p-3 outline-none focus:border-blue-500 transition-all">
                {MODELS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400">Description</label>
            <input type="text" required placeholder="A brief description shown on the card..." value={description}
              onChange={(e) => setDescription(e.target.value)} maxLength={300}
              className="w-full text-sm rounded-xl border border-slate-800 bg-slate-900/60 p-3 outline-none focus:border-blue-500 transition-all placeholder-slate-600"
            />
            <span className="text-[10px] text-slate-600">{description.length}/300</span>
          </div>

          {/* System Prompt */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400">System Prompt (Instructions)</label>
            <textarea required rows={8} placeholder="You are [Name], an expert in [domain]..."
              value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} maxLength={10000}
              className="w-full text-sm rounded-xl border border-slate-800 bg-slate-900/60 p-3 outline-none focus:border-blue-500 transition-all placeholder-slate-600 resize-none font-mono text-xs leading-relaxed"
            />
            <span className="text-[10px] text-slate-600">{systemPrompt.length}/10,000</span>
          </div>

          {/* Redirect URLs (collapsible) */}
          <div className="border border-slate-800/60 rounded-2xl overflow-hidden">
            <button type="button" onClick={() => setShowRedirects(!showRedirects)}
              className="w-full flex items-center justify-between px-4 py-3 text-xs font-bold text-slate-400 hover:text-slate-200 transition-colors">
              <span className="flex items-center gap-2"><Settings className="h-3.5 w-3.5" /> Redirect URLs (Optional)</span>
              {showRedirects ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showRedirects && (
              <div className="px-4 pb-4 space-y-3">
                {[
                  { label: "Claude", value: redirectClaude, set: setRedirectClaude, ph: "https://claude.ai/new?q=..." },
                  { label: "ChatGPT", value: redirectChatgpt, set: setRedirectChatgpt, ph: "https://chatgpt.com/?q=..." },
                  { label: "Gemini", value: redirectGemini, set: setRedirectGemini, ph: "https://gemini.google.com/app" },
                ].map((r) => (
                  <div key={r.label} className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">{r.label} Redirect</label>
                    <input type="url" placeholder={r.ph} value={r.value} onChange={(e) => r.set(e.target.value)}
                      className="w-full text-xs rounded-xl border border-slate-800 bg-slate-950 p-2.5 outline-none focus:border-blue-500 transition-all placeholder-slate-700"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit */}
          <button type="submit" disabled={submitting || (mode === "create" && slug.length >= 2 && slugResult !== null && !slugResult?.available)}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 text-white font-bold py-3.5 text-sm transition-all shadow-lg shadow-blue-500/20">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {submitting ? "Saving..." : mode === "create" ? "Create Assistant (Draft)" : "Save Changes"}
          </button>
        </form>
      </div>

      {/* Live Preview Panel */}
      <div className="lg:col-span-2">
        <div className="sticky top-8 space-y-4">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5" /> Live Preview
          </h2>

          {/* Card Preview */}
          <div className="bg-slate-900/80 border border-slate-800/60 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-2xl">{avatar || "🤖"}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-semibold">{category}</span>
            </div>
            <div>
              <h3 className="text-base font-bold">{name || "Assistant Name"}</h3>
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{description || "Your description will appear here..."}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-800/60 text-[11px]">
              <span className="text-slate-500">{model}</span>
              <span className="text-blue-400 font-bold">Chat Now →</span>
            </div>
          </div>

          {/* Chat Preview */}
          <div className="bg-slate-900/80 border border-slate-800/60 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800/60 flex items-center gap-2">
              <span className="text-lg">{avatar || "🤖"}</span>
              <span className="text-xs font-bold">{name || "Assistant"}</span>
            </div>
            <div className="p-4 space-y-3 min-h-[120px]">
              <div className="flex gap-2">
                <span className="shrink-0 h-6 w-6 rounded-full bg-slate-800 flex items-center justify-center text-xs">{avatar || "🤖"}</span>
                <div className="bg-slate-800 rounded-2xl rounded-tl-sm px-3 py-2 text-xs text-slate-300 max-w-[80%]">
                  Hi! I&apos;m {name || "your assistant"}. {description || "How can I help you today?"}
                </div>
              </div>
              {previewMsg && (
                <div className="flex gap-2 justify-end">
                  <div className="bg-blue-600 rounded-2xl rounded-tr-sm px-3 py-2 text-xs text-white max-w-[80%]">
                    {previewMsg}
                  </div>
                </div>
              )}
            </div>
            <div className="px-3 pb-3">
              <div className="flex gap-2">
                <input
                  type="text" placeholder="Test a message..." value={previewMsg}
                  onChange={(e) => setPreviewMsg(e.target.value)}
                  className="flex-1 text-xs rounded-xl border border-slate-800 bg-slate-950 p-2.5 outline-none focus:border-blue-500 transition-all placeholder-slate-600"
                />
                <button type="button" className="p-2.5 rounded-xl bg-blue-600 text-white shrink-0">
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {slug && (
            <div className="text-[10px] text-slate-600 text-center">
              URL: /assistant/<span className="text-blue-400">{slug}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
