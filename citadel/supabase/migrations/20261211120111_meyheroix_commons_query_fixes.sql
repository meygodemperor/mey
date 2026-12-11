-- MeyHeroix Commons query fixes (verified against the live API 2026-12-11):
-- the original keywords for these three cards returned book scans/PDFs as
-- first hits. Replacements verified to return landscape JPEG photos.
-- Seed file 20261211120105 patched in the same step (DB + file in sync).

update public.meyheroix_deeds
set commons_query = 'pelican rescue hook beach'
where commons_query = 'seabird rescue fishing line';

update public.meyheroix_deeds
set commons_query = 'volunteers planting trees park'
where commons_query = 'tree planting volunteers sapling street';

update public.meyheroix_challenges
set commons_query = 'food bank volunteers distributing'
where commons_query = 'soup kitchen volunteer serving food';
