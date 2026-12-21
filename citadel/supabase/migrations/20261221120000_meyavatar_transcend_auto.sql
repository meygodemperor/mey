-- Transcend auto-failure state: the abyss (Failure) eye auto-completes when
-- some but not all of the other eleven eyes are done that day. `auto` marks
-- rows the system set; a manual tap clears it and always wins.
alter table public.meyavatar_transcend
  add column if not exists auto boolean not null default false;
