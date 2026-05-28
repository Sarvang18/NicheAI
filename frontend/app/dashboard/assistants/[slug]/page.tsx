"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchCreatorAssistant } from "../../../../lib/api";
import { Assistant } from "../../../../types";
import AssistantBuilder from "../../../../components/builder/AssistantBuilder";
import { Loader2 } from "lucide-react";

export default function EditAssistantPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [assistant, setAssistant] = useState<Assistant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetchCreatorAssistant(slug)
      .then((a) => {
        if (a) setAssistant(a);
        else setError(true);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
      </div>
    );
  }

  if (error || !assistant) {
    return (
      <div className="text-center py-20">
        <span className="text-3xl block mb-2">😵</span>
        <h2 className="text-sm font-bold">Assistant not found</h2>
        <p className="text-xs text-slate-500 mt-1">It may not exist or you may not own it.</p>
      </div>
    );
  }

  return <AssistantBuilder mode="edit" initial={assistant} />;
}
