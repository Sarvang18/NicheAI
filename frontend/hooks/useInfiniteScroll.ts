"use client";

import { useEffect, useRef, useCallback, useState } from "react";

/**
 * Hook that triggers a callback when the user scrolls near the bottom.
 * Returns a ref to attach to the sentinel element and a loading state.
 */
export function useInfiniteScroll(
  callback: () => Promise<void>,
  hasMore: boolean
) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);

  const handleIntersect = useCallback(
    async (entries: IntersectionObserverEntry[]) => {
      const entry = entries[0];
      if (entry.isIntersecting && hasMore && !loading) {
        setLoading(true);
        try {
          await callback();
        } finally {
          setLoading(false);
        }
      }
    },
    [callback, hasMore, loading]
  );

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(handleIntersect, {
      rootMargin: "200px",
      threshold: 0,
    });

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [handleIntersect]);

  return { sentinelRef, loading };
}
