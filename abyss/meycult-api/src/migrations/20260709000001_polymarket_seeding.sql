-- ═══════════════════════════════════════════════════════════════
--  MeyCult — Phase 2: Polymarket Seeding (Migration 6)
--  Adds hero type system, source tracking, quest_sources table,
--  expanded lifecycle statuses with resolution_outcome
-- ═══════════════════════════════════════════════════════════════

-- 0. Drop old quest status constraint FIRST so we can safely update
ALTER TABLE quests DROP CONSTRAINT IF EXISTS quests_status_check;

-- 1. Heroes: add type system
ALTER TABLE heroes ADD COLUMN hero_type TEXT DEFAULT 'person'
  CHECK (hero_type IN ('person','nation','sports_team','crypto','corporation','organization'));
ALTER TABLE heroes ADD COLUMN type_data JSONB DEFAULT '{}';
ALTER TABLE heroes ADD COLUMN auto_generated BOOLEAN DEFAULT false;

UPDATE heroes SET hero_type = 'person' WHERE hero_type IS NULL OR hero_type = 'person';

-- 2. Quests: add source tracking + resolution_outcome
ALTER TABLE quests ADD COLUMN source_type TEXT DEFAULT 'manual'
  CHECK (source_type IN ('polymarket','manual','community'));
ALTER TABLE quests ADD COLUMN source_url TEXT;
ALTER TABLE quests ADD COLUMN confidence_score INTEGER DEFAULT 50;
ALTER TABLE quests ADD COLUMN resolution_outcome TEXT
  CHECK (resolution_outcome IN ('YES','NO') OR resolution_outcome IS NULL);

-- 3. Data migration: OPEN -> ACTIVE for the new lifecycle
UPDATE quests SET status = 'ACTIVE' WHERE status = 'OPEN';

-- 4. Add the new status constraint
ALTER TABLE quests ADD CONSTRAINT quests_status_check
  CHECK (status IN ('DRAFT','ACTIVE','LOCKED','RESOLVING','RESOLVED','SETTLED','CANCELLED'));

-- 5. Quest Sources: sync state per quest
CREATE TABLE IF NOT EXISTS quest_sources (
  source_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quest_id         UUID NOT NULL REFERENCES quests(quest_id) ON DELETE CASCADE,
  source_type      TEXT NOT NULL DEFAULT 'polymarket',
  pm_condition_id  TEXT,
  pm_event_id      TEXT,
  pm_slug          TEXT,
  last_synced      TIMESTAMPTZ DEFAULT NOW(),
  overridden_fields TEXT[] DEFAULT '{}',
  sync_data        JSONB DEFAULT '{}',
  UNIQUE(quest_id, source_type)
);

ALTER TABLE quest_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "quest_sources_read_public" ON quest_sources FOR SELECT USING (TRUE);

-- 6. Indexes
CREATE INDEX IF NOT EXISTS idx_quest_sources_pm_condition_id ON quest_sources(pm_condition_id);
CREATE INDEX IF NOT EXISTS idx_quests_status ON quests(status);
CREATE INDEX IF NOT EXISTS idx_heroes_hero_type ON heroes(hero_type);
