"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard, Bot, PlusCircle, BarChart3, LogOut, Sparkles, ChevronRight
} from "lucide-react";

interface CreatorProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [creator, setCreator] = useState<CreatorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/auth/me`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) {
          router.push("/auth/login");
        } else {
          setCreator(data);
        }
      })
      .catch(() => router.push("/auth/login"))
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = async () => {
    await fetch(`${API}/api/auth/logout`, { method: "POST", credentials: "include" });
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
          <span className="text-xs text-slate-400 font-medium">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  if (!creator) return null;

  const navItems = [
    { href: "/dashboard", icon: LayoutDashboard, label: "Overview" },
    { href: "/dashboard/assistants", icon: Bot, label: "Assistants" },
    { href: "/dashboard/assistants/new", icon: PlusCircle, label: "Create New" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} border-r border-slate-800/60 bg-slate-950 flex flex-col transition-all duration-300 shrink-0`}>
        {/* Logo */}
        <div className="h-16 flex items-center gap-2 px-4 border-b border-slate-800/60">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-500/20 shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            {sidebarOpen && (
              <span className="text-lg font-bold tracking-tight">
                Niche<span className="text-blue-400">AI</span>
              </span>
            )}
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-2 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all group"
            >
              <item.icon className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-blue-400 transition-colors" />
              {sidebarOpen && <span>{item.label}</span>}
            </Link>
          ))}
        </nav>

        {/* User */}
        <div className="border-t border-slate-800/60 p-3">
          <div className="flex items-center gap-3 px-2">
            {creator.avatarUrl ? (
              <img
                src={creator.avatarUrl}
                alt={creator.name}
                className="h-8 w-8 rounded-full object-cover border border-slate-700 shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-900/60 text-xs font-bold text-blue-300 shrink-0">
                {creator.name.charAt(0).toUpperCase()}
              </span>
            )}
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold truncate">{creator.name}</div>
                <div className="text-[10px] text-slate-500 truncate">{creator.email}</div>
              </div>
            )}
          </div>
          {sidebarOpen && (
            <button
              onClick={handleLogout}
              className="mt-3 w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-red-400 hover:bg-slate-800/40 transition-all"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
