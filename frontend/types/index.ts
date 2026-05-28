export interface Assistant {
  id?: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  avatar: string;
  redirectUrls: {
    claude?: string;
    chatgpt?: string;
    gemini?: string;
  };
  model: string;
  messageCount?: number;
  createdAt?: string;
  updatedAt?: string;
  similar?: Assistant[];
  // Phase 3 additions
  isDraft?: boolean;
  isPublished?: boolean;
  isFeatured?: boolean;
  avatarUrl?: string;
  ogImageUrl?: string;
  viewCount?: number;
  publishedAt?: string;
  systemPrompt?: string; // Only in creator/dashboard context
  creatorId?: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

// Phase 3 types
export interface DailyStat {
  date: string;
  gemini: number;
  groq: number;
}

export interface DashboardData {
  dailyStats: DailyStat[];
  totalMessages: number;
  assistantCount: number;
  totalViews: number;
  recentAssistants: Assistant[];
}

export interface AssistantAnalytics {
  date: string;
  messageCount: number;
  uniqueSessions: number;
  avgResponseTimeMs: number;
}

export interface SlugAvailability {
  available: boolean;
  slug: string;
  suggestions?: string[];
}

export interface CreatorProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
}
