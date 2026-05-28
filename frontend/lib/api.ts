import { Assistant, DashboardData, AssistantAnalytics, SlugAvailability } from "../types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

/**
 * Transforms backend response models into camelCase frontend structures
 * with the nested redirectUrls object expected by the UI components.
 */
export function transformBackendAssistant(r: any): Assistant {
  if (!r) return r;
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    category: r.category,
    avatar: r.avatar,
    redirectUrls: {
      claude: r.redirect_claude || r.redirectClaude || r.redirectUrls?.claude || undefined,
      chatgpt: r.redirect_chatgpt || r.redirectChatgpt || r.redirectUrls?.chatgpt || undefined,
      gemini: r.redirect_gemini || r.redirectGemini || r.redirectUrls?.gemini || undefined,
    },
    model: r.model,
    messageCount: r.messageCount ?? r.message_count ?? 0,
    viewCount: r.viewCount ?? r.view_count ?? 0,
    createdAt: r.createdAt || r.created_at,
    updatedAt: r.updatedAt || r.updated_at,
    isDraft: r.isDraft ?? r.is_draft ?? false,
    isPublished: r.isPublished ?? r.is_published ?? true,
    isFeatured: r.isFeatured ?? r.is_featured ?? false,
    publishedAt: r.publishedAt || r.published_at,
    systemPrompt: r.systemPrompt || r.system_prompt,
    creatorId: r.creatorId || r.creator_id,
    similar: Array.isArray(r.similar)
      ? r.similar.map((item: any) => transformBackendAssistant(item))
      : undefined,
  };
}

// ── Public Endpoints ──

export async function fetchAssistants(params?: {
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
  sort?: string;
}): Promise<{ assistants: Assistant[]; total: number; categories: string[]; hasMore: boolean }> {
  try {
    const url = new URL(`${API_BASE_URL}/api/assistants`);
    if (params?.category) url.searchParams.append("category", params.category);
    if (params?.search) url.searchParams.append("search", params.search);
    if (params?.limit) url.searchParams.append("limit", String(params.limit));
    if (params?.offset) url.searchParams.append("offset", String(params.offset));
    if (params?.sort) url.searchParams.append("sort", params.sort);

    const res = await fetch(url.toString(), { cache: "no-store" });

    if (!res.ok) throw new Error(`Failed to fetch assistants: ${res.statusText}`);

    const data = await res.json();
    return {
      assistants: (data.assistants || []).map(transformBackendAssistant),
      total: data.total || 0,
      categories: data.categories || [],
      hasMore: data.hasMore || false,
    };
  } catch (err) {
    console.error("API error in fetchAssistants:", err);
    throw err;
  }
}

export async function fetchAssistant(slug: string): Promise<Assistant | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/assistants/${slug}`, { cache: "no-store" });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Failed to fetch assistant: ${res.statusText}`);
    const data = await res.json();
    return transformBackendAssistant(data);
  } catch (err) {
    console.error(`API error in fetchAssistant(${slug}):`, err);
    return null;
  }
}

export async function fetchCategories(): Promise<string[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/assistants/categories`, { cache: "no-store" });
    if (!res.ok) throw new Error(`Failed to fetch categories: ${res.statusText}`);
    const data = await res.json();
    return data.categories || [];
  } catch (err) {
    console.error("API error in fetchCategories:", err);
    return [];
  }
}

export async function fetchFeaturedAssistants(): Promise<Assistant[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/assistants/featured`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.assistants || []).map(transformBackendAssistant);
  } catch { return []; }
}

export async function fetchTrendingAssistants(): Promise<Assistant[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/assistants/trending`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.assistants || []).map(transformBackendAssistant);
  } catch { return []; }
}

export async function fetchNewestAssistants(): Promise<Assistant[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/assistants/new`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.assistants || []).map(transformBackendAssistant);
  } catch { return []; }
}

// ── Creator Endpoints (require auth cookie) ──

export async function fetchDashboard(): Promise<DashboardData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/creator/dashboard`, { credentials: "include" });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function fetchCreatorAssistants(): Promise<Assistant[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/creator/assistants`, { credentials: "include" });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.assistants || []).map(transformBackendAssistant);
  } catch { return []; }
}

export async function fetchCreatorAssistant(slug: string): Promise<Assistant | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/creator/assistants/${slug}`, { credentials: "include" });
    if (!res.ok) return null;
    const data = await res.json();
    return transformBackendAssistant(data.assistant);
  } catch { return null; }
}

export async function createAssistant(body: Record<string, any>): Promise<{ success: boolean; assistant?: Assistant; errors?: any[] }> {
  const res = await fetch(`${API_BASE_URL}/api/creator/assistants`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (res.ok) return { success: true, assistant: transformBackendAssistant(data.assistant) };
  return { success: false, errors: data.errors || [{ message: data.error }] };
}

export async function updateAssistant(slug: string, body: Record<string, any>): Promise<{ success: boolean; assistant?: Assistant; errors?: any[] }> {
  const res = await fetch(`${API_BASE_URL}/api/creator/assistants/${slug}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (res.ok) return { success: true, assistant: transformBackendAssistant(data.assistant) };
  return { success: false, errors: data.errors || [{ message: data.error }] };
}

export async function publishAssistant(slug: string): Promise<boolean> {
  const res = await fetch(`${API_BASE_URL}/api/creator/assistants/${slug}/publish`, {
    method: "POST", credentials: "include",
  });
  return res.ok;
}

export async function unpublishAssistant(slug: string): Promise<boolean> {
  const res = await fetch(`${API_BASE_URL}/api/creator/assistants/${slug}/unpublish`, {
    method: "POST", credentials: "include",
  });
  return res.ok;
}

export async function deleteAssistant(slug: string): Promise<boolean> {
  const res = await fetch(`${API_BASE_URL}/api/creator/assistants/${slug}`, {
    method: "DELETE", credentials: "include",
  });
  return res.ok;
}

export async function fetchAssistantAnalytics(slug: string, days: number = 7): Promise<any> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/creator/analytics/${slug}?days=${days}`, { credentials: "include" });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function uploadAvatar(file: File, slug?: string): Promise<string | null> {
  const formData = new FormData();
  formData.append("avatar", file);
  if (slug) formData.append("slug", slug);

  try {
    const res = await fetch(`${API_BASE_URL}/api/creator/upload/avatar`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.url || null;
  } catch { return null; }
}
