-- MeyLearn: derived views must respect the caller's RLS (owner-run views
-- bypassed the profile policies and leaked cohort rows to learners).
alter view public.meylearn_user_summary set (security_invoker = true);
alter view public.meylearn_badges set (security_invoker = true);
