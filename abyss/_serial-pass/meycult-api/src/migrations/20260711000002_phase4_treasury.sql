-- ═══════════════════════════════════════════════════════════════
--  MeyCult — Phase 4 & 5: Treasury, Wager Tx, Parimutuel Settlement
-- ═══════════════════════════════════════════════════════════════

-- 1. Extend quest_wagers with on-chain fields
ALTER TABLE quest_wagers ADD COLUMN tx_hash TEXT;
ALTER TABLE quest_wagers ADD COLUMN fee_amount NUMERIC DEFAULT 0;

-- 2. Treasury ledger (every Fate/USDC movement)
CREATE TABLE treasury_ledger (
  ledger_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  direction     TEXT NOT NULL CHECK (direction IN ('DEBIT','CREDIT')),
  token         TEXT NOT NULL CHECK (token IN ('FATE','USDC')),
  amount        NUMERIC NOT NULL CHECK (amount > 0),
  category      TEXT NOT NULL,
  reference_id  TEXT,
  tx_hash       TEXT,
  account       TEXT,
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ledger_category ON treasury_ledger(category);
CREATE INDEX idx_ledger_created ON treasury_ledger(created_at);

ALTER TABLE treasury_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ledger_admin_only" ON treasury_ledger FOR SELECT USING (TRUE);

-- 3. Redemptions (Fate -> USDC)
CREATE TABLE redemptions (
  redemption_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id         UUID NOT NULL REFERENCES players(id),
  fate_burned       NUMERIC NOT NULL CHECK (fate_burned >= 10),
  usdc_sent         NUMERIC,
  burn_tx_hash      TEXT,
  payout_tx_hash    TEXT,
  status            TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved_burn','burned','paid','rejected')),
  requested_at      TIMESTAMPTZ DEFAULT NOW(),
  approved_at       TIMESTAMPTZ,
  paid_at           TIMESTAMPTZ
);

CREATE INDEX idx_redemptions_player ON redemptions(player_id);
CREATE INDEX idx_redemptions_status ON redemptions(status);

ALTER TABLE redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "redemptions_self" ON redemptions FOR ALL USING (player_id = auth.uid());
CREATE POLICY "redemptions_admin" ON redemptions FOR ALL USING (
  EXISTS (SELECT 1 FROM players p WHERE p.id = auth.uid() AND p.is_admin = true)
);

-- 4. Fee withdrawals
CREATE TABLE fee_withdrawals (
  withdrawal_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fate_burned     NUMERIC NOT NULL,
  usdc_sent       NUMERIC NOT NULL,
  burn_tx_hash    TEXT,
  payout_tx_hash  TEXT,
  status          TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','completed','rejected')),
  requested_at    TIMESTAMPTZ DEFAULT NOW(),
  approved_at     TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  notes           TEXT
);

ALTER TABLE fee_withdrawals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fee_withdrawals_admin" ON fee_withdrawals FOR ALL USING (
  EXISTS (SELECT 1 FROM players p WHERE p.id = auth.uid() AND p.is_admin = true)
);

-- 5. Store packs
CREATE TABLE store_packs (
  pack_id       TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  tier          TEXT NOT NULL CHECK (tier IN ('base','supporter')),
  price_usd     NUMERIC NOT NULL,
  influence     NUMERIC NOT NULL DEFAULT 0,
  fate          NUMERIC NOT NULL DEFAULT 0,
  merch_item    TEXT,
  sort_order    INTEGER DEFAULT 0,
  active        BOOLEAN DEFAULT true
);

CREATE TABLE store_purchases (
  purchase_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id         UUID NOT NULL REFERENCES players(id),
  pack_id           TEXT NOT NULL REFERENCES store_packs(pack_id),
  usdc_amount       NUMERIC NOT NULL,
  influence_amount  NUMERIC NOT NULL,
  fate_amount       NUMERIC NOT NULL,
  tx_hash           TEXT,
  merch_item        TEXT,
  fulfillment_status TEXT DEFAULT 'pending_manual',
  purchased_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(player_id, pack_id)
);

CREATE TABLE pack_loot (
  loot_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pack_id     TEXT NOT NULL REFERENCES store_packs(pack_id),
  item_id     TEXT NOT NULL,
  item_name   TEXT NOT NULL,
  item_type   TEXT,
  rarity      TEXT,
  released_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE store_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE pack_loot ENABLE ROW LEVEL SECURITY;

CREATE POLICY "store_packs_read_public" ON store_packs FOR SELECT USING (TRUE);
CREATE POLICY "store_purchases_self" ON store_purchases FOR SELECT USING (player_id = auth.uid());
CREATE POLICY "pack_loot_read_public" ON pack_loot FOR SELECT USING (TRUE);
