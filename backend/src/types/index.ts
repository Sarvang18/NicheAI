export interface Assistant {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  avatar: string;
  systemPrompt: string; // BACKEND ONLY — never send to client
  redirectClaude?: string;
  redirectChatgpt?: string;
  redirectGemini?: string;
  model: string;
  isPublished: boolean;
  creatorId?: string;
  messageCount: number;
  createdAt: Date;
  updatedAt: Date;
  // Phase 3 additions
  isDraft?: boolean;
  isFeatured?: boolean;
  avatarUrl?: string;
  ogImageUrl?: string;
  viewCount?: number;
  publishedAt?: Date;
}

export type PublicAssistant = Omit<Assistant, "systemPrompt">;

export interface Creator {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  googleId: string;
  createdAt: Date;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface Session {
  id: string;
  sessionUuid: string;
  createdAt: Date;
  lastSeenAt: Date;
  messageCount: number;
}

export interface JWTPayload {
  creatorId: string;
  email: string;
  name: string;
  iat?: number;
  exp?: number;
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
  recentAssistants: PublicAssistant[];
}

export interface AssistantAnalyticsRow {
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

export interface CreateAssistantInput {
  slug: string;
  name: string;
  category: string;
  description: string;
  systemPrompt: string;
  avatar: string;
  model?: string;
  redirectClaude?: string;
  redirectChatgpt?: string;
  redirectGemini?: string;
}

export interface UpdateAssistantInput {
  name?: string;
  category?: string;
  description?: string;
  systemPrompt?: string;
  avatar?: string;
  model?: string;
  redirectClaude?: string;
  redirectChatgpt?: string;
  redirectGemini?: string;
}

declare global {
  namespace Express {
    interface Request {
      creator?: JWTPayload;
    }
  }
}
