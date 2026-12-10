-- ============================================================================
-- Migration: meyavatar_bug_reports_environment
-- Purpose:   A completed bug report records WHERE the completion was
--            verified — dev (fixed locally, not yet deployed) or production
--            (deployed and verified live) — so future work can tell what
--            still needs to ship from what is already live. Open reports
--            carry no environment yet.
-- ============================================================================

alter table public.meyavatar_bug_reports
  add column if not exists environment text
    check (environment in ('dev', 'production'));

alter table public.meyavatar_bug_reports
  drop constraint if exists meyavatar_bug_reports_status_check;

alter table public.meyavatar_bug_reports
  add constraint meyavatar_bug_reports_completion_check
  check (
    (status = 'not_yet_completed' and environment is null)
    or (status = 'completed' and environment in ('dev', 'production'))
  );

comment on column public.meyavatar_bug_reports.environment is
  'Where completion was verified: dev (local only) or production (deployed live). Null while open.';
