-- MeyAgency cleanup: drop the stray meyagency_places table + window
-- index created by two aborted draft migrations during
-- build (the live schema is the 202612171400* set; quest places are
-- place/lat/lng columns on meyagency_quests). Empty table, no FKs in.

drop table if exists public.meyagency_places;
drop index if exists public.meyagency_seasons_window_idx;
