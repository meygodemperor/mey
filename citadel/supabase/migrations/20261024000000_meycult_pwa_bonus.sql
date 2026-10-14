-- Migration: meycult_pwa_bonus
-- Adds a flag recording that the player installed the PWA (detected via
-- display-mode: standalone), which earns an extra 222 of their cult's coin
-- at launch. Granted once; never re-choosable.
alter table public.meycult_profiles
  add column if not exists pwa_bonus    boolean not null default false,
  add column if not exists pwa_bonus_at timestamptz;
