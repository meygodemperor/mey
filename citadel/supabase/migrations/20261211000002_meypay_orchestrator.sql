-- ============================================================================
-- Migration: meypay_orchestrator
-- Purpose:   MeyPay — the payment orchestrator for the Mey ecosystem.
--            A simulated provider (Stripe-test-mode style) settles through
--            signed webhooks; MeyPay verifies, dedupes and applies only
--            legal state edges. Every money movement is an append-only,
--            double-entry ledger row pair; payouts split platform fee and
--            seller share. All mutations happen in Next route handlers with
--            the server-side service client — the browser only reads
--            (RLS below grants public SELECT, no anon writes).
-- Amounts are integer minor units (cents). Seeds ride this migration.
-- webhook_events.provider_event_id is deliberately NOT unique: every
-- delivery is its own row, so a duplicate delivery stays visible as a
-- 'duplicate' row after the handler dedupes it against the processed one.
-- ============================================================================

create table public.meypay_merchants (
  id          uuid not null primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  descriptor  text not null default '',
  fee_bps     integer not null default 290 check (fee_bps between 0 and 1000),
  currency    text not null default 'USD',
  created_at  timestamptz not null default now()
);
comment on table public.meypay_merchants is 'MeyPay demo merchants — platform fee in bps, payout currency.';

create table public.meypay_payments (
  id               uuid not null primary key default gen_random_uuid(),
  merchant_id      uuid not null references public.meypay_merchants(id),
  idempotency_key  text not null,
  amount_cents     integer not null check (amount_cents > 0),
  captured_cents   integer not null default 0 check (captured_cents >= 0),
  refunded_cents   integer not null default 0 check (refunded_cents >= 0),
  currency         text not null default 'USD',
  state            text not null default 'requires_payment'
                   check (state in (
                     'requires_payment', 'processing', 'requires_action',
                     'authorized', 'capture_failed', 'captured', 'settled',
                     'paid_out', 'failed', 'partially_refunded', 'refunded',
                     'disputed')),
  description      text not null default '',
  card_brand       text not null default '',
  card_last4       text not null default '',
  test_card        text not null default '',
  failure_code     text,
  failure_message  text,
  capture_attempts integer not null default 0,
  next_retry_at    timestamptz,
  fx_base          text,
  fx_quote         text,
  fx_rate          numeric(18, 8),
  fx_amount        numeric(18, 2),
  fx_as_of         date,
  captured_at      timestamptz,
  settled_at       timestamptz,
  paid_out_at      timestamptz,
  metadata         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (merchant_id, idempotency_key)
);
comment on table public.meypay_payments is 'Payment intents and their lifecycle state; idempotency_key is unique per merchant.';

create table public.meypay_attempts (
  id          uuid not null primary key default gen_random_uuid(),
  payment_id  uuid not null references public.meypay_payments(id) on delete cascade,
  kind        text not null check (kind in ('authorize', 'capture', 'refund', 'payout', 'dispute', 'auth_confirm')),
  status      text not null,
  provider_ref text not null default '',
  detail      text not null default '',
  created_at  timestamptz not null default now()
);
comment on table public.meypay_attempts is 'Provider attempts (authorize/capture/…) behind each payment.';

create table public.meypay_payouts (
  id            uuid not null primary key default gen_random_uuid(),
  merchant_id   uuid not null references public.meypay_merchants(id),
  gross_cents   integer not null check (gross_cents > 0),
  fee_cents     integer not null check (fee_cents >= 0),
  amount_cents  integer not null check (amount_cents > 0),
  currency      text not null default 'USD',
  state         text not null default 'pending' check (state in ('pending', 'paid')),
  created_at    timestamptz not null default now(),
  paid_at       timestamptz
);
comment on table public.meypay_payouts is 'Merchant payouts; amount_cents is the seller share, fee_cents the retained platform fee.';

create table public.meypay_ledger_entries (
  id            uuid not null primary key default gen_random_uuid(),
  payment_id    uuid references public.meypay_payments(id),
  merchant_id   uuid references public.meypay_merchants(id),
  payout_id     uuid references public.meypay_payouts(id),
  kind          text not null check (kind in (
                  'authorization', 'capture', 'settlement', 'payout',
                  'refund', 'dispute_hold', 'dispute_release', 'dispute_loss')),
  account       text not null check (account in (
                  'processor_clearing', 'authorizations_hold', 'seller_payable',
                  'platform_fees', 'settlement_clearing', 'payout_clearing',
                  'refunds_payable', 'dispute_holds', 'dispute_losses')),
  debit_cents   integer not null default 0 check (debit_cents >= 0),
  credit_cents  integer not null default 0 check (credit_cents >= 0),
  currency      text not null default 'USD',
  memo          text not null default '',
  created_at    timestamptz not null default now(),
  check ((debit_cents > 0) <> (credit_cents > 0))
);
comment on table public.meypay_ledger_entries is 'Append-only double-entry ledger; each money event writes balanced debit/credit pairs.';

create table public.meypay_payout_payments (
  payout_id    uuid not null references public.meypay_payouts(id) on delete cascade,
  payment_id   uuid not null references public.meypay_payments(id) on delete cascade,
  gross_cents  integer not null,
  fee_cents    integer not null,
  seller_cents integer not null,
  primary key (payout_id, payment_id)
);

create table public.meypay_disputes (
  id            uuid not null primary key default gen_random_uuid(),
  payment_id    uuid not null references public.meypay_payments(id) on delete cascade,
  reason        text not null default '',
  amount_cents  integer not null check (amount_cents > 0),
  state         text not null default 'open' check (state in ('open', 'won', 'lost')),
  evidence_due  date,
  created_at    timestamptz not null default now(),
  resolved_at   timestamptz
);
comment on table public.meypay_disputes is 'Chargebacks/disputes; opening one freezes the captured funds in dispute_holds.';

create table public.meypay_webhook_events (
  id                uuid not null primary key default gen_random_uuid(),
  provider_event_id text not null,
  type              text not null,
  payment_id        uuid references public.meypay_payments(id),
  signature_valid   boolean not null default false,
  status            text not null default 'processed'
                    check (status in ('processed', 'duplicate', 'rejected_signature',
                                      'ignored_out_of_order', 'replayed')),
  deliveries        integer not null default 1,
  payload           jsonb not null default '{}'::jsonb,
  received_at       timestamptz not null default now(),
  processed_at      timestamptz
);
comment on table public.meypay_webhook_events is 'Every simulator webhook delivery: signature verdict, dedupe status, payload.';

create table public.meypay_recon_runs (
  id          uuid not null primary key default gen_random_uuid(),
  filename    text not null default '',
  line_count  integer not null default 0,
  matched     integer not null default 0,
  exceptions  integer not null default 0,
  status      text not null default 'running' check (status in ('running', 'complete', 'failed')),
  created_at  timestamptz not null default now()
);
comment on table public.meypay_recon_runs is 'Settlement-file reconciliation runs (parsed in the recon job route).';

create table public.meypay_recon_exceptions (
  id             uuid not null primary key default gen_random_uuid(),
  run_id         uuid not null references public.meypay_recon_runs(id) on delete cascade,
  kind           text not null check (kind in ('missing_in_ledger', 'amount_mismatch', 'duplicate', 'missing_in_file')),
  payment_id     uuid references public.meypay_payments(id),
  provider_ref   text not null default '',
  expected_cents integer,
  file_cents     integer,
  detail         text not null default '',
  created_at     timestamptz not null default now()
);
comment on table public.meypay_recon_exceptions is 'Every settlement line that did not match the ledger, with both amounts.';

create table public.meypay_sim_config (
  id                integer not null primary key default 1 check (id = 1),
  duplicate_webhooks boolean not null default true,
  out_of_order      boolean not null default false,
  updated_at        timestamptz not null default now()
);
comment on table public.meypay_sim_config is 'Singleton simulator behaviour switches (console settings page).';

create index meypay_payments_merchant_idx on public.meypay_payments (merchant_id, created_at desc);
create index meypay_payments_state_idx on public.meypay_payments (state);
create index meypay_payments_retry_idx on public.meypay_payments (next_retry_at) where state = 'capture_failed';
create index meypay_ledger_payment_idx on public.meypay_ledger_entries (payment_id, created_at);
create index meypay_attempts_payment_idx on public.meypay_attempts (payment_id, created_at);
create index meypay_webhooks_payment_idx on public.meypay_webhook_events (payment_id, received_at desc);
create index meypay_webhooks_eventid_idx on public.meypay_webhook_events (provider_event_id);
create index meypay_disputes_payment_idx on public.meypay_disputes (payment_id);

-- ----------------------------------------------------------------------------
-- RLS: the console reads publicly; writes are server-only (service client
-- bypasses RLS; route handlers are the only mutation path).
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
  tables text[] := array[
    'meypay_merchants', 'meypay_payments', 'meypay_attempts',
    'meypay_ledger_entries', 'meypay_payouts', 'meypay_payout_payments',
    'meypay_disputes', 'meypay_webhook_events', 'meypay_recon_runs',
    'meypay_recon_exceptions', 'meypay_sim_config'
  ];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format(
      'create policy %I_public_read on public.%I for select to anon, authenticated using (true)',
      t, t);
  end loop;
end $$;

alter publication supabase_realtime add table public.meypay_payments;
alter publication supabase_realtime add table public.meypay_ledger_entries;
alter publication supabase_realtime add table public.meypay_webhook_events;
alter publication supabase_realtime add table public.meypay_payouts;
alter publication supabase_realtime add table public.meypay_disputes;

-- ----------------------------------------------------------------------------
-- Seeds: two merchants, a spread of payments in different states, balanced
-- ledger entries derived from each payment's lifecycle, one paid payout,
-- one open dispute, one prior reconciliation run, seeded webhook log.
-- ----------------------------------------------------------------------------
insert into public.meypay_merchants (id, slug, name, descriptor, fee_bps, currency) values
  ('10000000-0000-4000-8000-000000000001', 'meyvanguard-armory', 'MeyVanguard Armory', 'MeyVanguard field gear storefront', 290, 'USD'),
  ('10000000-0000-4000-8000-000000000002', 'meybuddy-field-kits', 'MeyBuddy Field Kits', 'MeyBuddy expedition kits — billed in ZAR', 250, 'ZAR');

insert into public.meypay_sim_config (id, duplicate_webhooks, out_of_order) values (1, true, false);

-- Payout grouping the two paid-out MeyVanguard payments (gross 17400 =
-- 12900 + 4500; fee 505 = 374 + 131; seller share 16895).
insert into public.meypay_payouts (id, merchant_id, gross_cents, fee_cents, amount_cents, currency, state, created_at, paid_at)
values ('30000000-0000-4000-8000-000000000001',
        '10000000-0000-4000-8000-000000000001', 17400, 505, 16895, 'USD', 'paid',
        now() - interval '30 hours', now() - interval '29 hours');

do $$
declare
  p record;
  bps integer;
  fee integer;
  seller integer;
  rfee integer;
  rseller integer;
  dfee integer;
  dseller integer;
  remain integer;
  t0 timestamptz;
  pid uuid;
begin
  for p in
    select * from (values
      ('01'::text, '10000000-0000-4000-8000-000000000001'::uuid, 'seed_mva_12900', 12900, 'paid_out'::text, 'Visa', '4242', 'approve', 12900, 0, 31, 'MeyVanguard response field kit — first full run'),
      ('02', '10000000-0000-4000-8000-000000000001', 'seed_mva_4500', 4500, 'paid_out', 'Mastercard', '5105', 'approve', 4500, 0, 30, 'Spare magazine pouch pair'),
      ('03', '10000000-0000-4000-8000-000000000001', 'seed_mva_8900', 8900, 'settled', 'Visa', '4242', 'approve', 8900, 0, 5, 'Ration crates — settled this morning'),
      ('04', '10000000-0000-4000-8000-000000000002', 'seed_mbf_124000', 124000, 'settled', 'Visa', '4242', 'approve', 124000, 0, 3, 'MeyBuddy 72-hour field kits'),
      ('05', '10000000-0000-4000-8000-000000000001', 'seed_mva_6600', 6600, 'captured', 'Amex', '0005', 'approve', 6600, 0, 2, 'Range day — captured, awaiting settlement'),
      ('06', '10000000-0000-4000-8000-000000000002', 'seed_mbf_45900', 45900, 'captured', 'Visa', '4242', 'approve', 45900, 0, 1, 'Water purification units'),
      ('07', '10000000-0000-4000-8000-000000000001', 'seed_mva_21000', 21000, 'authorized', 'Visa', '4242', 'approve', 0, 0, 1, 'Pre-order — plate set (authorisation hold only)'),
      ('08', '10000000-0000-4000-8000-000000000002', 'seed_mbf_18900', 18900, 'authorized', 'Mastercard', '5105', 'approve', 0, 0, 0, 'Group booking deposit — MeyBuddy basecamp'),
      ('09', '10000000-0000-4000-8000-000000000001', 'seed_mva_3300', 3300, 'failed', 'Visa', '0002', 'decline', 0, 0, 4, 'Declined by issuer (test card …0002)'),
      ('10', '10000000-0000-4000-8000-000000000001', 'seed_mva_15000', 15000, 'requires_action', 'Visa', '3220', 'auth_challenge', 0, 0, 1, '3-D Secure challenge pending (test card …3220)'),
      ('11', '10000000-0000-4000-8000-000000000002', 'seed_mbf_9900', 9900, 'capture_failed', 'Visa', '0195', 'timeout', 0, 0, 2, 'Capture timed out at provider — worker retry queued'),
      ('12', '10000000-0000-4000-8000-000000000002', 'seed_mbf_76000', 76000, 'disputed', 'Visa', '4242', 'approve', 76000, 0, 26, 'Dispute opened — funds frozen in dispute_holds'),
      ('13', '10000000-0000-4000-8000-000000000001', 'seed_mva_20000', 20000, 'partially_refunded', 'Visa', '4242', 'approve', 20000, 7500, 8, 'Partial refund — one crate returned'),
      ('14', '10000000-0000-4000-8000-000000000001', 'seed_mva_5400', 5400, 'requires_payment', '', '', '', 0, 0, 0, 'Intent created, card not yet presented')
    ) as v(suffix, merchant_id, idem, amount_cents, state, brand, last4, test_card, captured_cents, refunded_cents, hours_ago, descr)
  loop
    pid := ('20000000-0000-4000-8000-0000000000' || p.suffix)::uuid;
    t0 := now() - make_interval(hours => p.hours_ago);
    select fee_bps into bps from public.meypay_merchants where id = p.merchant_id;
    fee := round(p.captured_cents * bps / 10000.0)::integer;
    seller := p.captured_cents - fee;

    insert into public.meypay_payments (
      id, merchant_id, idempotency_key, amount_cents, captured_cents, refunded_cents,
      currency, state, description, card_brand, card_last4, test_card,
      failure_code, failure_message, capture_attempts, next_retry_at,
      captured_at, settled_at, paid_out_at, created_at, updated_at)
    select pid, p.merchant_id, p.idem, p.amount_cents, p.captured_cents, p.refunded_cents,
      m.currency, p.state, p.descr, p.brand, p.last4, p.test_card,
      case when p.state = 'failed' then 'card_declined' end,
      case when p.state = 'failed' then 'Your card was declined. (simulator …0002)' end,
      case when p.state = 'capture_failed' then 2 else 0 end,
      case when p.state = 'capture_failed' then now() - interval '5 minutes' end,
      case when p.captured_cents > 0 then t0 + interval '2 minutes' end,
      case when p.state in ('settled', 'paid_out', 'disputed') then t0 + interval '20 minutes' end,
      case when p.state = 'paid_out' then t0 + interval '25 minutes' end,
      t0, t0
    from public.meypay_merchants m where m.id = p.merchant_id;

    -- Attempts
    if p.state <> 'requires_payment' then
      insert into public.meypay_attempts (payment_id, kind, status, provider_ref, detail, created_at) values
        (pid, 'authorize',
         case p.state when 'failed' then 'declined' when 'requires_action' then 'requires_action' else 'approved' end,
         'sim_auth_' || p.suffix,
         case p.state
           when 'failed' then 'Simulator declined the authorisation (…0002).'
           when 'requires_action' then 'Simulator requires 3-D Secure authentication (…3220).'
           when 'capture_failed' then 'Authorised; capture timed out at the provider (…0195).'
           else 'Simulator approved the authorisation.' end,
         t0 + interval '1 minute');
    end if;
    if p.captured_cents > 0 then
      insert into public.meypay_attempts (payment_id, kind, status, provider_ref, detail, created_at)
      values (pid, 'capture', 'succeeded', 'sim_cap_' || p.suffix, 'Simulator captured the authorised funds.', t0 + interval '2 minutes');
    end if;
    if p.state = 'capture_failed' then
      insert into public.meypay_attempts (payment_id, kind, status, provider_ref, detail, created_at) values
        (pid, 'capture', 'timeout', 'sim_cap_' || p.suffix || '_a1', 'Capture attempt 1 timed out — backoff queued.', t0 + interval '3 minutes'),
        (pid, 'capture', 'timeout', 'sim_cap_' || p.suffix || '_a2', 'Capture attempt 2 timed out — worker will retry.', t0 + interval '4 minutes');
    end if;
    if p.refunded_cents > 0 then
      insert into public.meypay_attempts (payment_id, kind, status, provider_ref, detail, created_at)
      values (pid, 'refund', 'succeeded', 'sim_ref_' || p.suffix, 'Partial refund issued by the merchant.', t0 + interval '30 minutes');
    end if;
    if p.state = 'paid_out' then
      insert into public.meypay_attempts (payment_id, kind, status, provider_ref, detail, created_at)
      values (pid, 'payout', 'succeeded', 'sim_pay_' || p.suffix, 'Seller share paid out in payout …0001.', t0 + interval '25 minutes');
    end if;
    if p.state = 'disputed' then
      insert into public.meypay_attempts (payment_id, kind, status, provider_ref, detail, created_at)
      values (pid, 'dispute', 'opened', 'sim_dis_' || p.suffix, 'Dispute opened — captured funds frozen.', t0 + interval '40 minutes');
    end if;

    -- Ledger: authorization pair
    if p.state not in ('requires_payment', 'failed', 'requires_action') then
      insert into public.meypay_ledger_entries (payment_id, merchant_id, kind, account, debit_cents, credit_cents, currency, memo, created_at) values
        (pid, p.merchant_id, 'authorization', 'processor_clearing', p.amount_cents, 0, (select currency from public.meypay_merchants where id = p.merchant_id), 'Authorisation hold placed', t0 + interval '1 minute'),
        (pid, p.merchant_id, 'authorization', 'authorizations_hold', 0, p.amount_cents, (select currency from public.meypay_merchants where id = p.merchant_id), 'Authorisation hold placed', t0 + interval '1 minute');
    end if;

    -- Ledger: capture split (Dr hold / Cr seller payable / Cr platform fees)
    if p.captured_cents > 0 then
      insert into public.meypay_ledger_entries (payment_id, merchant_id, kind, account, debit_cents, credit_cents, currency, memo, created_at) values
        (pid, p.merchant_id, 'capture', 'authorizations_hold', p.captured_cents, 0, (select currency from public.meypay_merchants where id = p.merchant_id), 'Capture — hold released', t0 + interval '2 minutes'),
        (pid, p.merchant_id, 'capture', 'seller_payable', 0, seller, (select currency from public.meypay_merchants where id = p.merchant_id), 'Capture — seller share (' || bps || ' bps fee retained separately)', t0 + interval '2 minutes'),
        (pid, p.merchant_id, 'capture', 'platform_fees', 0, fee, (select currency from public.meypay_merchants where id = p.merchant_id), 'Capture — platform fee', t0 + interval '2 minutes');
    end if;

    -- Ledger: settlement pair
    if p.state in ('settled', 'paid_out', 'disputed') then
      insert into public.meypay_ledger_entries (payment_id, merchant_id, kind, account, debit_cents, credit_cents, currency, memo, created_at) values
        (pid, p.merchant_id, 'settlement', 'settlement_clearing', p.amount_cents, 0, (select currency from public.meypay_merchants where id = p.merchant_id), 'Provider settlement received', t0 + interval '20 minutes'),
        (pid, p.merchant_id, 'settlement', 'processor_clearing', 0, p.amount_cents, (select currency from public.meypay_merchants where id = p.merchant_id), 'Provider settlement received', t0 + interval '20 minutes');
    end if;

    -- Ledger: payout pair (seller share leaves seller_payable)
    if p.state = 'paid_out' then
      insert into public.meypay_ledger_entries (payment_id, merchant_id, payout_id, kind, account, debit_cents, credit_cents, currency, memo, created_at) values
        (pid, p.merchant_id, '30000000-0000-4000-8000-000000000001', 'payout', 'seller_payable', seller, 0, (select currency from public.meypay_merchants where id = p.merchant_id), 'Payout — seller share paid', t0 + interval '25 minutes'),
        (pid, p.merchant_id, '30000000-0000-4000-8000-000000000001', 'payout', 'payout_clearing', 0, seller, (select currency from public.meypay_merchants where id = p.merchant_id), 'Payout — seller share paid', t0 + interval '25 minutes');
    end if;

    -- Ledger: partial refund (fee share reverses pro-rata)
    if p.refunded_cents > 0 then
      rfee := round(p.refunded_cents * bps / 10000.0)::integer;
      rseller := p.refunded_cents - rfee;
      insert into public.meypay_ledger_entries (payment_id, merchant_id, kind, account, debit_cents, credit_cents, currency, memo, created_at) values
        (pid, p.merchant_id, 'refund', 'seller_payable', rseller, 0, (select currency from public.meypay_merchants where id = p.merchant_id), 'Partial refund — seller share reversed', t0 + interval '30 minutes'),
        (pid, p.merchant_id, 'refund', 'platform_fees', rfee, 0, (select currency from public.meypay_merchants where id = p.merchant_id), 'Partial refund — fee share reversed', t0 + interval '30 minutes'),
        (pid, p.merchant_id, 'refund', 'refunds_payable', 0, p.refunded_cents, (select currency from public.meypay_merchants where id = p.merchant_id), 'Partial refund owed to cardholder', t0 + interval '30 minutes');
    end if;

    -- Ledger: dispute freeze on the un-refunded remainder
    if p.state = 'disputed' then
      remain := p.captured_cents - p.refunded_cents;
      dfee := round(remain * bps / 10000.0)::integer;
      dseller := remain - dfee;
      insert into public.meypay_ledger_entries (payment_id, merchant_id, kind, account, debit_cents, credit_cents, currency, memo, created_at) values
        (pid, p.merchant_id, 'dispute_hold', 'seller_payable', dseller, 0, (select currency from public.meypay_merchants where id = p.merchant_id), 'Dispute opened — seller share frozen', t0 + interval '40 minutes'),
        (pid, p.merchant_id, 'dispute_hold', 'platform_fees', dfee, 0, (select currency from public.meypay_merchants where id = p.merchant_id), 'Dispute opened — fee share frozen', t0 + interval '40 minutes'),
        (pid, p.merchant_id, 'dispute_hold', 'dispute_holds', 0, remain, (select currency from public.meypay_merchants where id = p.merchant_id), 'Dispute opened — funds frozen until resolved', t0 + interval '40 minutes');
    end if;
  end loop;
end $$;

insert into public.meypay_payout_payments (payout_id, payment_id, gross_cents, fee_cents, seller_cents) values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 12900, 374, 12526),
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 4500, 131, 4369);

insert into public.meypay_disputes (payment_id, reason, amount_cents, state, evidence_due, created_at)
values ('20000000-0000-4000-8000-000000000012', 'Product not received — cardholder disputes a field-kit delivery',
        76000, 'open', current_date + 7, now() - interval '26 hours');

insert into public.meypay_webhook_events (provider_event_id, type, payment_id, signature_valid, status, deliveries, payload, received_at, processed_at) values
  ('evt_seed_01_authorized', 'payment.authorized', '20000000-0000-4000-8000-000000000001', true, 'processed', 2, '{"id":"evt_seed_01_authorized","type":"payment.authorized","payment_id":"20000000-0000-4000-8000-000000000001","amount_cents":12900,"currency":"USD"}'::jsonb, now() - interval '31 hours', now() - interval '31 hours'),
  ('evt_seed_01_authorized', 'payment.authorized', '20000000-0000-4000-8000-000000000001', true, 'duplicate', 1, '{"id":"evt_seed_01_authorized","type":"payment.authorized","payment_id":"20000000-0000-4000-8000-000000000001","amount_cents":12900,"currency":"USD"}'::jsonb, now() - interval '31 hours' + interval '2 seconds', null),
  ('evt_seed_03_settled', 'payment.settled', '20000000-0000-4000-8000-000000000003', true, 'processed', 1, '{"id":"evt_seed_03_settled","type":"payment.settled","payment_id":"20000000-0000-4000-8000-000000000003","amount_cents":8900,"currency":"USD"}'::jsonb, now() - interval '5 hours', now() - interval '5 hours'),
  ('evt_seed_09_failed', 'payment.failed', '20000000-0000-4000-8000-000000000009', true, 'processed', 1, '{"id":"evt_seed_09_failed","type":"payment.failed","payment_id":"20000000-0000-4000-8000-000000000009","amount_cents":3300,"currency":"USD","failure_code":"card_declined"}'::jsonb, now() - interval '4 hours', now() - interval '4 hours');

insert into public.meypay_recon_runs (id, filename, line_count, matched, exceptions, status, created_at)
values ('40000000-0000-4000-8000-000000000001', 'settlement_2026-12-10.csv', 4, 3, 1, 'complete', now() - interval '20 hours');

insert into public.meypay_recon_exceptions (run_id, kind, payment_id, provider_ref, expected_cents, file_cents, detail)
values ('40000000-0000-4000-8000-000000000001', 'amount_mismatch',
        '20000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003',
        8900, 8800, 'Settlement file amount differs from the captured ledger amount by 100.');