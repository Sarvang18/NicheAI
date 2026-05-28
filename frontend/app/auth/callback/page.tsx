"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

/**
 * Handles the OAuth redirect parameters after coming back from the passport callback.
 */
function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const success = searchParams.get("success");
    if (success === "true") {
      // Redirect home, where login state will update via cookie checks
      router.push("/");
      // Refresh to ensure cookies and header components update
      setTimeout(() => {
        router.refresh();
      }, 100);
    } else {
      router.push("/auth/login?error=oauth_failed");
    }
  }, [router, searchParams]);

  return (
    <div className="text-center space-y-4">
      <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto" />
      <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
        Completing authentication...
      </h2>
      <p className="text-xs text-slate-500">
        Setting up your secure creator session. Just a moment.
      </p>
    </div>
  );
}

export default function CallbackPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
      <Suspense
        fallback={
          <div className="text-center space-y-4">
            <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto" />
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
              Initializing secure redirect...
            </h2>
          </div>
        }
      >
        <CallbackHandler />
      </Suspense>
    </div>
  );
}
