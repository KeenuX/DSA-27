-- DSA 27-Step Mastery Roadmap Tracker — Sync Gaps Migration (0002)
-- Safe and idempotent: adds missing columns without modifying or deleting existing data.

alter table public.profiles
  add column if not exists lc_easy_solved int default 0,
  add column if not exists lc_medium_solved int default 0,
  add column if not exists lc_hard_solved int default 0,
  add column if not exists lc_rating int default 0,
  add column if not exists cf_max_rating int default 0,
  add column if not exists cf_rank text,
  add column if not exists last_synced_at timestamptz,
  add column if not exists last_lc_synced_at timestamptz,
  add column if not exists last_cf_synced_at timestamptz,
  add column if not exists maintenance_paused_days int default 0,
  add column if not exists daily_tasks_done jsonb default '{}'::jsonb,
  add column if not exists unlocked_achievements jsonb default '{}'::jsonb;

alter table public.activity_days
  add column if not exists maintenance_done boolean default false;

alter table public.contests
  add column if not exists external_id text,
  add column if not exists external_url text;

-- Helpful index for loading review history chronologically per user
create index if not exists idx_review_events_user_done_at
  on public.review_events (user_id, done_at asc);
