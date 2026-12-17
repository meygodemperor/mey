-- MeySaviour origin labels: seeded demo rows and build-probe rows must
-- never render identically to live operational rows. `origin` is derived
-- at write time by the routes/seed and displayed as a chip in the UI.

alter table public.meysaviour_incidents
  add column origin text not null default 'live'
    check (origin in ('live', 'seeded', 'probe'));
alter table public.meysaviour_donations
  add column origin text not null default 'live'
    check (origin in ('live', 'seeded', 'probe'));

-- Seeded founding-round rows (migration 100006/100007).
update public.meysaviour_incidents set origin = 'seeded'
where code in ('INC-CT-2601', 'INC-DB-2602', 'INC-GE-2511', 'INC-MT-2603', 'INC-MK-2509');
update public.meysaviour_donations set origin = 'seeded'
where reference in ('DON-CT-0001', 'DON-CT-0002', 'DON-MD-0003', 'DON-GE-0004');

-- Build-proof rows created during verification (GDACS accept proof and
-- offline-outbox proof) stay on the public record, labelled as probes.
update public.meysaviour_incidents set origin = 'probe'
where code in ('INC-B6ED52', 'INC-4A1309');
