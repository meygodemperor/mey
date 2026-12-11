-- MeyHeroix demo seats: link the two sign-in demo accounts (created via the
-- Supabase Auth admin API: mara@meyheroix.demo, priya@meyheroix.demo, shared
-- demo password heroix-hero-66 — see src/lib/demo-seats.ts) to their seeded
-- hero profiles so people can sign in and act as real heroes.

update public.meyheroix_profiles
set user_id = 'f1ef71a8-3c92-4b5e-8945-d118b768abb2'::uuid
where slug = 'mara-vales';

update public.meyheroix_profiles
set user_id = 'f5271b1e-556d-406f-a258-d8fee9699f58'::uuid
where slug = 'priya-nair';
