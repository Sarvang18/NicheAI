-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Creators (people who build assistants)
CREATE TABLE creators (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         TEXT UNIQUE NOT NULL,
  name          TEXT NOT NULL,
  avatar_url    TEXT,
  google_id     TEXT UNIQUE NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Assistants
CREATE TABLE assistants (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug            TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  description     TEXT NOT NULL,
  category        TEXT NOT NULL,
  avatar          TEXT NOT NULL,
  system_prompt   TEXT NOT NULL,
  redirect_claude TEXT,
  redirect_chatgpt TEXT,
  redirect_gemini TEXT,
  model           TEXT NOT NULL DEFAULT 'gemini-1.5-flash',
  is_published    BOOLEAN DEFAULT true,
  creator_id      UUID REFERENCES creators(id) ON DELETE SET NULL,
  message_count   INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Anonymous sessions
CREATE TABLE sessions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_uuid  TEXT UNIQUE NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  last_seen_at  TIMESTAMPTZ DEFAULT NOW(),
  message_count INTEGER DEFAULT 0,
  ip_hash       TEXT
);

-- Chat messages (per session per assistant)
CREATE TABLE messages (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_uuid  TEXT NOT NULL REFERENCES sessions(session_uuid),
  assistant_id  UUID NOT NULL REFERENCES assistants(id),
  role          TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content       TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_assistants_slug        ON assistants(slug);
CREATE INDEX idx_assistants_category    ON assistants(category);
CREATE INDEX idx_assistants_published   ON assistants(is_published);
CREATE INDEX idx_messages_session       ON messages(session_uuid);
CREATE INDEX idx_messages_assistant     ON messages(assistant_id);
CREATE INDEX idx_sessions_uuid         ON sessions(session_uuid);
