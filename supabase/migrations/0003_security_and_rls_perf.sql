-- DSA 27-Step Mastery Roadmap Tracker — Security & Performance Advisor Fixes (0003)
-- Safe and idempotent: clears 3/4 Security Advisor warnings and all 10 Performance Advisor warnings.

-- 1. Security Advisor: lock mutable search_path on trigger function
alter function public.handle_updated_at() set search_path = public;

-- 2. Security Advisor: prevent direct RPC execution of SECURITY DEFINER trigger function
-- (The auth.users AFTER INSERT trigger continues to execute automatically as the owner.)
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 3. Performance Advisor: evaluate auth.uid() once per query via (select auth.uid())
-- instead of re-evaluating it for every scanned row.
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "own problem_progress" on public.problem_progress;
create policy "own problem_progress" on public.problem_progress
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own problem_notes" on public.problem_notes;
create policy "own problem_notes" on public.problem_notes
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own review_events" on public.review_events;
create policy "own review_events" on public.review_events
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own activity_days" on public.activity_days;
create policy "own activity_days" on public.activity_days
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own contests" on public.contests;
create policy "own contests" on public.contests
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own lab_progress" on public.lab_progress;
create policy "own lab_progress" on public.lab_progress
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own assessment_results" on public.assessment_results;
create policy "own assessment_results" on public.assessment_results
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own mock_interviews" on public.mock_interviews;
create policy "own mock_interviews" on public.mock_interviews
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own checklist_overrides" on public.checklist_overrides;
create policy "own checklist_overrides" on public.checklist_overrides
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
