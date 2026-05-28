import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { fetchAssistant } from "../../../lib/api";
import { getCategoryStyles } from "../../../lib/assistants";
import Navbar from "../../../components/Navbar";
import AssistantCard from "../../../components/AssistantCard";
import { MessageSquare, ExternalLink, ShieldCheck, Sparkles } from "lucide-react";

interface AssistantPageProps {
  params: {
    slug: string;
  };
}

export const dynamic = "force-dynamic";

// Generate dynamic SEO metadata per assistant (SSR)
export async function generateMetadata({ params }: AssistantPageProps): Promise<Metadata> {
  const assistant = await fetchAssistant(params.slug);
  if (!assistant) {
    return {
      title: "Assistant Not Found - NicheAI",
    };
  }

  return {
    title: `${assistant.name} — NicheAI`,
    description: assistant.description,
    openGraph: {
      title: `${assistant.name} | NicheAI Platform`,
      description: assistant.description,
      type: "website",
    },
  };
}

export default async function AssistantPage({ params }: AssistantPageProps) {
  const { slug } = params;
  const assistant = await fetchAssistant(slug);

  if (!assistant) {
    notFound();
  }

  const { name, category, description, avatar, redirectUrls, model, similar } = assistant;
  const badgeColor = getCategoryStyles(category);
  const similarAssistants = similar || [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300 text-slate-800 dark:text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        
        {/* Breadcrumb */}
        <div className="mb-8">
          <Link
            href="/"
            className="text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            ← Back to assistants
          </Link>
        </div>

        {/* 1. Assistant Profile Header Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 mb-16">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            
            {/* Emoji Avatar */}
            <span className="flex h-24 w-24 shrink-0 select-none items-center justify-center rounded-2xl bg-slate-100 text-5xl dark:bg-slate-800 shadow-md">
              {avatar}
            </span>

            {/* Profile Info */}
            <div className="flex-1 text-center md:text-left space-y-4">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                  {name}
                </h1>
                <span className={`rounded-full border px-3.5 py-1 text-xs font-semibold uppercase tracking-wider ${badgeColor}`}>
                  {category}
                </span>
              </div>

              <p className="text-base sm:text-lg leading-relaxed text-slate-500 dark:text-slate-400 max-w-2xl">
                {description}
              </p>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-xs font-semibold text-slate-400 dark:text-slate-500">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4 text-blue-500" />
                  Domain-Scoped System Prompt
                </span>
                <span className="mx-1">•</span>
                <span className="flex items-center gap-1">
                  <Sparkles className="h-4 w-4 text-violet-500" />
                  Active Model: {model}
                </span>
              </div>

              {/* Chat CTAs */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-800/80">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2 justify-center md:justify-start">
                  Choose a Chat Option:
                </h3>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                  {/* Direct platform chat */}
                  <Link
                    href={`/chat/${slug}`}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 text-sm font-bold text-white hover:bg-blue-500 hover:scale-[1.02] active:scale-[0.98] shadow-md shadow-blue-500/20 transition-all text-center"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>Chat Directly on Platform</span>
                  </Link>

                  {/* External redirect URLs */}
                  {redirectUrls && (redirectUrls.claude || redirectUrls.chatgpt) && (
                    <div className="flex flex-wrap gap-2 justify-center">
                      {redirectUrls.claude && (
                        <a
                          href={redirectUrls.claude}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-all"
                        >
                          <span>Open in Claude</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {redirectUrls.chatgpt && (
                        <a
                          href={redirectUrls.chatgpt}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-all"
                        >
                          <span>Open in ChatGPT</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Similar Assistants Recommendations */}
        {similarAssistants.length > 0 && (
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mb-6 tracking-tight">
              Similar Assistants You May Like
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similarAssistants.map((sa) => (
                <AssistantCard key={sa.slug} assistant={sa} />
              ))}
            </div>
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
