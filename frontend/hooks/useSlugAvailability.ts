"use client";

import { useState, useEffect } from "react";
import { useDebounce } from "./useDebounce";
import { SlugAvailability } from "../types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

/**
 * Hook that checks slug availability with debouncing.
 */
export function useSlugAvailability(slug: string) {
  const [result, setResult] = useState<SlugAvailability | null>(null);
  const [checking, setChecking] = useState(false);
  const debouncedSlug = useDebounce(slug, 400);

  useEffect(() => {
    if (!debouncedSlug || debouncedSlug.length < 2) {
      setResult(null);
      return;
    }

    let cancelled = false;
    setChecking(true);

    fetch(`${API_BASE}/api/creator/assistants/check-slug/${debouncedSlug}`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch(() => {
        if (!cancelled) setResult(null);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => { cancelled = true; };
  }, [debouncedSlug]);

  return { result, checking };
}
