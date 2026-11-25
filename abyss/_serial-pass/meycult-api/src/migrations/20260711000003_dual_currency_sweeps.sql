-- ═══════════════════════════════════════════════════════════════
--  MeyCult — Dual-currency wagering + Sweepstakes compliance
-- ═══════════════════════════════════════════════════════════════

-- 1. Wager currency (Fate primary, Influence secondary)
ALTER TABLE quest_wagers ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'FATE'
  CHECK (currency IN ('FATE','INFLUENCE'));

-- 2. Per-player Fate playthrough tracking (sweepstakes redemption gate)
ALTER TABLE players ADD COLUMN IF NOT EXISTS total_fate_wagered NUMERIC DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS total_fate_redeemed NUMERIC DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS kyc_status TEXT DEFAULT 'none'
  CHECK (kyc_status IN ('none','pending','verified','rejected'));

-- 3. AMOE (free entry) claims — daily free Fate faucet + mail-in
CREATE TABLE IF NOT EXISTS amoe_claims (
  claim_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id   UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  method      TEXT NOT NULL DEFAULT 'daily_faucet' CHECK (method IN ('daily_faucet','mail_in')),
  amount      NUMERIC NOT NULL DEFAULT 0,
  tx_hash     TEXT,
  claim_date  DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(player_id, method, claim_date)
);

ALTER TABLE amoe_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "amoe_claims_self" ON amoe_claims FOR SELECT USING (player_id = auth.uid());
