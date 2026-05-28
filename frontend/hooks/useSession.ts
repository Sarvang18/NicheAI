"use client";

import { useEffect, useState } from "react";

/**
 * Standard UUID v4 generator with secure fallback.
 */
function generateUUID(): string {
  if (typeof window !== "undefined" && window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }
  
  // RFC4122 v4 UUID generator fallback
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Returns a stable anonymous session UUID stored in localStorage.
 * Ensures the same visitor maintains the same chat history on reload.
 */
export function useSession() {
  const [sessionId, setSessionId] = useState<string>("");

  useEffect(() => {
    const STORAGE_KEY = "niche_ai_session_id";
    let stored = localStorage.getItem(STORAGE_KEY);

    // Simple regex to check for valid UUID shape
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!stored || !uuidPattern.test(stored)) {
      stored = generateUUID();
      localStorage.setItem(STORAGE_KEY, stored);
    }

    setSessionId(stored);
  }, []);

  return { sessionId };
}
export default useSession;
