-- Phase 3 migration: Creator dashboard, draft/publish, analytics, featured

-- Add Phase 3 columns to assistants table
ALTER TABLE assistants ADD COLUMN IF NOT EXISTS is_draft BOOLEAN DEFAULT false;
ALTER TABLE assistants ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;
ALTER TABLE assistants ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE assistants ADD COLUMN IF NOT EXISTS og_image_url TEXT;
ALTER TABLE assistants ADD COLUMN IF NOT EXISTS view_count INTEGER DEFAULT 0;
ALTER TABLE assistants ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

-- Set published_at for existing published assistants
UPDATE assistants SET published_at = created_at WHERE is_published = true AND published_at IS NULL;

-- Slug reservations table (temporary slug locks during builder usage)
CREATE TABLE IF NOT EXISTS slug_reservations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  reserved_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 minutes')
);

-- Creator stats rollup table (daily aggregates from DynamoDB)
CREATE TABLE IF NOT EXISTS creator_stats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  total_messages INTEGER DEFAULT 0,
  total_sessions INTEGER DEFAULT 0,
  avg_response_time_ms REAL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(creator_id, date)
);

-- Featured assistants table (editorially curated)
CREATE TABLE IF NOT EXISTS featured_assistants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assistant_id UUID NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  featured_at TIMESTAMPTZ DEFAULT NOW(),
  sort_order INTEGER DEFAULT 0,
  UNIQUE(assistant_id)
);

-- New indexes
CREATE INDEX IF NOT EXISTS idx_assistants_featured ON assistants(is_featured) WHERE is_featured = true;
CREATE INDEX IF NOT EXISTS idx_assistants_draft ON assistants(is_draft);
CREATE INDEX IF NOT EXISTS idx_assistants_view_count ON assistants(view_count DESC);
CREATE INDEX IF NOT EXISTS idx_assistants_published_at ON assistants(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_slug_reservations_expires ON slug_reservations(expires_at);
CREATE INDEX IF NOT EXISTS idx_creator_stats_date ON creator_stats(creator_id, date);
CREATE INDEX IF NOT EXISTS idx_featured_sort ON featured_assistants(sort_order);
