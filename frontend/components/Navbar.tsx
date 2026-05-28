"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, LogOut, LayoutDashboard, ShieldAlert } from "lucide-react";

interface CreatorProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

export default function Navbar() {
  const [creator, setCreator] = useState<CreatorProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  // Check authentication status on mount
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch(`${apiBaseUrl}/api/auth/me`, {
          headers: {
            "Content-Type": "application/json",
          },
          // Keep cookie session values
          credentials: "include",
        });

        if (res.ok) {
          const data = await res.json();
          setCreator(data);
        } else {
          setCreator(null);
        }
      } catch (err) {
        console.error("Auth check failed in Navbar:", err);
      } finally {
        setLoading(false);
      }
    }

    checkAuth();
  }, [apiBaseUrl]);

  // Handle Logout
  const handleLogout = async () => {
    try {
      const res = await fetch(`${apiBaseUrl}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (res.ok) {
        setCreator(null);
        // Redirect to homepage after logging out
        window.location.href = "/";
      }
    } catch (err) {
      console.error("Logout request failed:", err);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/40 bg-white/75 backdrop-blur-md transition-colors duration-300 dark:border-slate-800/40 dark:bg-slate-950/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-500/20 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white bg-clip-text">
            Niche<span className="text-blue-600 dark:text-blue-400">AI</span>
          </span>
        </Link>
        
        {/* Navigation & Auth */}
        <nav className="flex items-center gap-4 sm:gap-6">
          <Link
            href="/browse"
            className="text-sm font-medium text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400 transition-colors"
          >
            Browse
          </Link>

          {!loading && (
            <>
              {creator ? (
                <div className="flex items-center gap-3 sm:gap-4">
                  {/* Dashboard link */}
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400 transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span className="hidden sm:inline">Dashboard</span>
                  </Link>

                  {/* Creator Avatar & Logged state */}
                  <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-3 sm:pl-4">
                    {creator.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={creator.avatarUrl}
                        alt={creator.name}
                        className="h-7 w-7 rounded-full object-cover border border-slate-200 dark:border-slate-800"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                        {creator.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="hidden md:inline text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {creator.name}
                    </span>
                  </div>

                  {/* Logout Button */}
                  <button
                    onClick={handleLogout}
                    className="flex items-center justify-center h-8 w-8 rounded-lg text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                    title="Log Out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/auth/login"
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 transition-all shadow-sm cursor-pointer"
                >
                  Creator Login
                </Link>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
