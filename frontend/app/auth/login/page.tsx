import { Metadata } from "next";
import Navbar from "../../../components/Navbar";
import { Shield, Sparkles, BarChart3, LayoutGrid } from "lucide-react";

export const metadata: Metadata = {
  title: "Creator Portal Sign In - NicheAI",
  description: "Sign in with Google to access creator dashboard and publish your custom AI assistants.",
};

export default function LoginPage() {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
  const googleAuthUrl = `${apiBaseUrl}/api/auth/google`;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300 text-slate-800 dark:text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden p-8 sm:p-12 space-y-8">
          
          {/* Header */}
          <div className="text-center space-y-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-2xl dark:bg-blue-900/40 shadow-inner">
              👑
            </span>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Creator Portal
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Publish custom, domain-scoped assistants and watch user interaction grow
            </p>
          </div>

          {/* Explanation of Privileges */}
          <div className="space-y-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl p-6 border border-slate-100 dark:border-slate-900">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Creator Account Benefits:
            </h2>

            <ul className="space-y-4">
              <li className="flex gap-3">
                <LayoutGrid className="h-5 w-5 text-blue-500 shrink-0" />
                <div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Custom Assistant Builder
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Define custom system prompts, select model defaults, specify redirect links, and add custom avatars.
                  </p>
                </div>
              </li>

              <li className="flex gap-3">
                <BarChart3 className="h-5 w-5 text-violet-500 shrink-0" />
                <div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Analytics Dashboard
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Track daily metrics, total message counts, active conversation numbers, and Gemini-to-Groq provider fallbacks.
                  </p>
                </div>
              </li>

              <li className="flex gap-3">
                <Shield className="h-5 w-5 text-emerald-500 shrink-0" />
                <div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Secure Prompts & Hosting
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Our database-backed architecture ensures prompt rules are never leaked to clients, protected by strict input filters.
                  </p>
                </div>
              </li>
            </ul>
          </div>

          {/* OAuth button */}
          <div className="space-y-4">
            <a
              href={googleAuthUrl}
              className="flex items-center justify-center gap-3 w-full rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 px-6 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 hover:scale-[1.01] active:scale-[0.99] transition-all text-center shadow-lg cursor-pointer"
            >
              <Sparkles className="h-5 w-5 text-yellow-400" />
              <span>Continue with Google</span>
            </a>
            
            <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 leading-relaxed">
              By logging in, you agree to NicheAI&apos;s creator policies. Google credentials are only used for profile mapping.
            </p>
          </div>

        </div>
      </main>
    </div>
  );
}
