-- MeyHeroix: pin search_path on the RLS helper (Supabase advisor 0011).
-- Recreated with fully-qualified names and an empty search_path.

create or replace function public.meyheroix_my_hero_id()
returns uuid
language sql
stable
set search_path = ''
as $$
  select id from public.meyheroix_profiles where user_id = auth.uid() limit 1
$$;
