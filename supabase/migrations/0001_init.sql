-- DSA 27-Step Mastery Roadmap Tracker — Supabase Schema & RLS Policies

create extension if not exists pgcrypto;

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique,
  lc_username text,
  cf_handle text,
  lc_total_solved int default 0,
  lc_contests_count int default 0,
  cf_rating int default 0,
  plan text check (plan in ('beginner', 'accelerated')) default 'beginner',
  plan_start date default current_date,
  maintenance_mode boolean default false,
  settings jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.problem_progress (
  user_id uuid references auth.users on delete cascade not null,
  problem_id text not null,
  status text check (status in ('todo', 'attempted', 'solved_hint', 'solved')) default 'todo',
  used_hint boolean default false,
  attempts int default 0,
  time_spent_sec int default 0,
  first_attempt_at timestamptz,
  solved_at timestamptz,
  bookmarked boolean default false,
  key_pattern text,
  complexity text,
  dp_stages jsonb default '{"recursion":false,"memoization":false,"tabulation":false,"spaceOpt":false}'::jsonb,
  review_enrolled boolean default false,
  review_stage int default 0,
  next_review_at date,
  mastery text check (mastery in ('new', 'learning', 'reviewing', 'mastered')) default 'new',
  device_id text,
  updated_at timestamptz default now(),
  primary key (user_id, problem_id)
);

create table if not exists public.problem_notes (
  user_id uuid references auth.users on delete cascade not null,
  problem_id text not null,
  note_md text default '',
  solution_code text default '',
  solution_lang text default 'java',
  github_url text default '',
  updated_at timestamptz default now(),
  primary key (user_id, problem_id)
);

create table if not exists public.review_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  problem_id text not null,
  stage int not null,
  outcome text check (outcome in ('nailed', 'struggled')) not null,
  done_at timestamptz default now()
);

create table if not exists public.activity_days (
  user_id uuid references auth.users on delete cascade not null,
  day date not null,
  solved_count int default 0,
  reviews_count int default 0,
  minutes int default 0,
  primary key (user_id, day)
);

create table if not exists public.contests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  platform text check (platform in ('lc', 'cf')) not null,
  name text not null,
  kind text check (kind in ('live', 'virtual')) not null,
  contest_date date not null,
  solved int default 0,
  rank int,
  rating_before int,
  rating_after int,
  upsolve jsonb default '[]'::jsonb,
  notes text default '',
  updated_at timestamptz default now()
);

create table if not exists public.lab_progress (
  user_id uuid references auth.users on delete cascade not null,
  ds_key text not null,
  implemented boolean default false,
  dry_run boolean default false,
  from_memory boolean default false,
  github_url text default '',
  notes text default '',
  updated_at timestamptz default now(),
  primary key (user_id, ds_key)
);

create table if not exists public.assessment_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  phase int not null,
  checklist jsonb default '{}'::jsonb,
  passed boolean default false,
  duration_sec int default 0,
  notes text default '',
  taken_at timestamptz default now()
);

create table if not exists public.mock_interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  taken_at timestamptz default now(),
  problem text not null,
  self_rating int check (self_rating between 1 and 5) default 3,
  went_wrong text default '',
  edge_cases_missed text default ''
);

create table if not exists public.checklist_overrides (
  user_id uuid references auth.users on delete cascade not null,
  item_key text not null,
  checked boolean not null,
  updated_at timestamptz default now(),
  primary key (user_id, item_key)
);

-- Updated_at triggers
drop trigger if exists set_updated_at_profiles on public.profiles;
create trigger set_updated_at_profiles before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_problem_progress on public.problem_progress;
create trigger set_updated_at_problem_progress before update on public.problem_progress
  for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_problem_notes on public.problem_notes;
create trigger set_updated_at_problem_notes before update on public.problem_notes
  for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_contests on public.contests;
create trigger set_updated_at_contests before update on public.contests
  for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_lab_progress on public.lab_progress;
create trigger set_updated_at_lab_progress before update on public.lab_progress
  for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_checklist_overrides on public.checklist_overrides;
create trigger set_updated_at_checklist_overrides before update on public.checklist_overrides
  for each row execute function public.handle_updated_at();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enable Row Level Security on every table
alter table public.profiles enable row level security;
alter table public.problem_progress enable row level security;
alter table public.problem_notes enable row level security;
alter table public.review_events enable row level security;
alter table public.activity_days enable row level security;
alter table public.contests enable row level security;
alter table public.lab_progress enable row level security;
alter table public.assessment_results enable row level security;
alter table public.mock_interviews enable row level security;
alter table public.checklist_overrides enable row level security;

-- RLS Policies
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own problem_progress" on public.problem_progress;
create policy "own problem_progress" on public.problem_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own problem_notes" on public.problem_notes;
create policy "own problem_notes" on public.problem_notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own review_events" on public.review_events;
create policy "own review_events" on public.review_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own activity_days" on public.activity_days;
create policy "own activity_days" on public.activity_days
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own contests" on public.contests;
create policy "own contests" on public.contests
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own lab_progress" on public.lab_progress;
create policy "own lab_progress" on public.lab_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own assessment_results" on public.assessment_results;
create policy "own assessment_results" on public.assessment_results
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own mock_interviews" on public.mock_interviews;
create policy "own mock_interviews" on public.mock_interviews
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own checklist_overrides" on public.checklist_overrides;
create policy "own checklist_overrides" on public.checklist_overrides
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
