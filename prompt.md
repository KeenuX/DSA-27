# PROMPT: Build "DSA Roadmap Tracker" — a progress-tracking website for the 27-Step Java DSA & Competitive Programming Curriculum

> **How to use this file:** Paste the whole file into your AI coding tool (Claude Code, Cursor, Lovable, v0, Bolt, etc.). If you also have the roadmap PDF ("DSA in Java — 27-Step Mastery Roadmap"), attach it. The PDF is the source of truth if it conflicts with Appendix B. Appendix B contains the full dataset so the build works even without the PDF.

---

## 1. Role and objective

You are a senior full-stack engineer and product designer. Build a production-quality, responsive web app that turns the attached 27-step roadmap into an interactive tracker. A learner must be able to:

1. Follow the roadmap step by step (Step 0 → Step 27) with every LeetCode and Codeforces problem in it.
2. Mark progress, write notes, and track revision using the roadmap's own spaced-repetition system.
3. Follow the Beginner (20–25 wk) or Accelerated (12–16 wk) timeline and the weekly schedule, and see whether they are on track.
4. Sign in so progress is saved to their account, **or** use the app with zero setup, with progress saved in the browser (localStorage / IndexedDB).
5. Have all of this in a clean UI **similar in layout and feel to Striver's A2Z DSA Sheet (takeuforward)**: accordion sections, a problem table with checkboxes, progress bars, difficulty badges, and a notes/revision column. Do **not** copy Striver's logo, branding, text, or assets. The design must be original; only the interaction pattern is borrowed.

Do not ask clarifying questions. Make sensible decisions, state them briefly in the README, and ship working code.

---

## 2. Recommended tech stack (use unless you have a strong reason not to)

| Concern | Choice |
|---|---|
| Framework | Next.js 14+ (App Router) + TypeScript (strict) |
| Styling | Tailwind CSS + shadcn/ui (Radix primitives), lucide-react icons |
| State | Zustand (with `persist` middleware pattern) + TanStack Query for remote sync |
| Auth + DB | Supabase (Auth: email/password, Google, GitHub; Postgres with Row Level Security). Firebase is an acceptable alternative. |
| Local persistence | `localStorage` for small data, **IndexedDB (via `idb-keyval` or Dexie)** for notes and solution code |
| Charts | Recharts |
| Markdown notes | `react-markdown` + `remark-gfm`; code highlighting with `shiki` or `prism` |
| Validation | Zod |
| Testing | Vitest + React Testing Library; Playwright for 3 critical flows |
| Deploy | Vercel (frontend) + Supabase (backend). Provide `.env.example`. |

**Hard requirement:** The app must run fully and correctly with **no backend env variables set** (Guest / Local-only mode). Auth UI must detect missing config and show "Cloud sync unavailable, running in local mode" instead of crashing.

---

## 3. Source of truth and data layer

- Convert the roadmap into typed, static JSON/TS files under `/src/data/`: `roadmap.ts` (phases, steps, concepts), `problems.ts` (LeetCode and Codeforces problems), `schedule.ts` (weekly schedule and timelines), `lab.ts` (13 from-scratch data structures), `assessments.ts` (phase assessments), `checklist.ts` (final readiness), `reference.ts` (Java toolkit, complexity table, math table, fast-I/O template).
- **Stable IDs:** `lc-<number>` (e.g. `lc-1929`) and `cf-<id>` (e.g. `cf-4A`, `cf-670D1`). Never use array indexes as IDs. User progress references these IDs, so they must never change between releases.
- **Link generation:**
  - LeetCode: `https://leetcode.com/problems/<slug>/` where `slug` = canonical title lower-cased, non-alphanumerics replaced with `-`, and repeated or trailing dashes trimmed. Allow an optional `slug` override field per problem for exceptions. Add a build-time script that flags any problem without a verified slug.
  - Codeforces: split ID with regex `^(\d+)([A-Z]\d?)$` → `https://codeforces.com/problemset/problem/<contest>/<index>` (e.g. `670D1` → `/670/D1`).
- Data versioning: `DATA_VERSION` constant. If problems are added or removed later, a migration function must preserve existing user progress.
- Verify at build time (unit test): total counts match Appendix B (**28 steps incl. Step 0, 171 LeetCode problems, 66 Codeforces problems**).

---

## 4. UI / UX specification (Striver-A2Z-inspired, original design)

### 4.1 Visual language
- Light and dark theme (system default + manual toggle, persisted). Accent colour: warm orange/red gradient. Neutral grays elsewhere. Rounded-xl cards, subtle borders, generous spacing, readable 14–16 px table text.
- Typography: Inter (UI), JetBrains Mono (code).
- Difficulty badges: Easy = green, Medium = amber, Hard = red. Requirement badges: `Mandatory` (solid) / `Optional` (outline). Level chips: `A Foundation`, `B Intermediate`, `C Advanced`. Codeforces rating chip colours follow CF rank colours (gray <1200, green 1200–1399, cyan 1400–1599, blue 1600–1899, violet 1900–2099).
- Skeleton loaders, optimistic updates, toast notifications, smooth accordion animation, keyboard-friendly focus rings.

### 4.2 Core layout
- **Top navbar:** logo/name, nav (Dashboard · Roadmap · Today · Revision · Contests · Lab · Reference · Profile), theme toggle, sync-status pill (`Local only` / `Synced` / `Syncing…` / `Offline`), user menu or "Sign in" button.
- **Roadmap page (hero screen):**
  1. Header: roadmap title, overall progress ring + `x / y solved`, platform toggle (`Both | LeetCode | Codeforces`), search box, filters (status, difficulty, level A/B/C, mandatory only, bookmarked only, CF rating range), "Expand all / Collapse all", "Reset progress" (with confirm).
  2. Five **Phase** banners (Phase 1–5) with their own progress bars.
  3. Under each phase, **Step accordions** (Step 1 … Step 27, plus Step 0 and Math as "Prerequisites"). Each accordion header shows: step number, title, core-concept chips, `solved/total` count, mini progress bar, and a ✔ badge when 100% of mandatory items are done.
  4. Opening an accordion reveals: (a) **Core Concepts** list; (b) **LeetCode table** grouped by Level A/B/C; (c) **Codeforces table** sorted by rating; (d) a "Mark mandatory as done" bulk action (with confirm).
- **Problem table columns (desktop):** `Status` (checkbox/segmented control) · `#` · `Problem` (external link, opens in new tab) · `Difficulty / Rating` · `Pattern` · `Req` (M/O) · `Why solve this` (tooltip or expandable row) · `Note` (icon: filled if a note exists) · `Revise ★` (bookmark toggle) · `Time` (timer/last time) · `Reviews` (D3·D7·D14·D30 mini dots).
- **Mobile:** table collapses into cards; swipe-friendly status control; sticky bottom bar with overall progress.
- **Problem detail drawer** (opens on row click, right-side sheet): status, timer, hint-used toggle, time spent, attempt count, "Key pattern and O(T/S)" fields, markdown notes, optional saved solution code (Java default, syntax highlighted), GitHub solution link, review history, and "Why solve this".
- **Empty states, 404, and error boundaries** must be designed, not default.

---

## 5. Routes / pages

| Route | Purpose |
|---|---|
| `/` | Landing page: what this is, "Start in guest mode" CTA, "Sign in" CTA, screenshot placeholder, feature highlights |
| `/dashboard` | Personal stats and widgets (see F-30s) |
| `/roadmap` | Main tracker (section 4.2). Deep-linkable: `/roadmap#step-9` scrolls to and opens that step |
| `/today` | Today's plan: weekly-schedule tasks, due revisions, recommended next problems |
| `/revision` | Spaced-repetition queue + the printable log table |
| `/contests` | CF/LC contest log, rating history chart, virtual contest tracker, CF rating-ladder progress |
| `/lab` | Java From-Scratch Implementation Lab (13 data structures) |
| `/assessments` | Phase-wise mastery assessments + mock interview log |
| `/reference` | Step 0 Java toolkit, complexity table, math table, fast I/O template, DSU reference code, contest-constraint cheat sheet |
| `/checklist` | Final readiness checklist |
| `/profile` | Account, handles (LeetCode/Codeforces), plan settings, data import/export, danger zone |
| `/login`, `/signup`, `/forgot-password`, `/auth/callback` | Auth flows |
| `/u/[username]` | *(P2)* Optional public read-only progress page |

---

## 6. Functional requirements

Priority: **P0** = must ship, **P1** = should ship, **P2** = nice to have.

### 6.1 Progress tracking
- **F-01 (P0)** Per-problem status with four states taken from the roadmap's "Indep/Hint" tracking: `Not started`, `Attempted`, `Solved with hint`, `Solved independently`. Checkbox click cycles or opens a small menu. Any "solved" state counts toward completion; "Solved independently" is tracked separately in stats.
- **F-02 (P0)** Per-step, per-phase, per-level (A/B/C), per-platform and overall progress, each computed both for *all* problems and for *mandatory-only*.
- **F-03 (P0)** Mandatory vs Optional awareness (`[M]` / `[O]`): filter, badges, and separate progress numbers. A step is "Complete" when all its mandatory problems are solved.
- **F-04 (P0)** Persist `firstAttemptAt`, `solvedAt`, `attempts`, `timeSpentSec`, `usedHint`.
- **F-05 (P0)** Per-problem notes (markdown) + "Key Pattern" and "Time/Space complexity" text fields (matches the roadmap's tracking-log columns).
- **F-06 (P1)** Save solution code per problem (language dropdown, default Java) and an optional GitHub link.
- **F-07 (P0)** Revision star (bookmark) toggle and a "Bookmarked only" filter.
- **F-08 (P1)** Built-in **problem timer** (start/pause/stop) in the drawer. Show the roadmap's rules as soft hints: *"30 min reached, consider enrolling in revision"* and *"35 min timed-practice limit"* (Accelerated plan). Time over 30 min auto-flags the problem for revision.
- **F-09 (P0)** Search (title, number, pattern, tag), filters (status, difficulty, level, platform, mandatory, bookmarked, has-note, due-for-revision, CF rating range) and sorting. Filters persist in the URL query string.
- **F-10 (P1)** Bulk actions: mark whole step's mandatory items done, clear step progress (always with confirm + undo toast for 8 s).
- **F-11 (P1)** Keyboard shortcuts: `/` focus search, `j/k` move between rows, `x` toggle solved, `n` open note, `r` toggle revision star, `?` show shortcuts modal.

### 6.2 Spaced repetition and revision (roadmap §14)
- **F-20 (P0)** Implement the exact cycle: **Day 0 (first attempt) → Day 3 → Day 7 → Day 14 → Day 30**. Dates are computed from the first-attempt date.
- **F-21 (P0)** Auto-enroll a problem when it was solved with a hint, took >30 min, or was manually starred. Allow manual enroll/un-enroll.
- **F-22 (P0)** `/revision` page: tabs `Due today`, `Overdue`, `Upcoming`, `Mastered`. Each item shows which review step is due (D3/D7/D14/D30), what to do at that step (D3 re-solve from blank editor · D7 verify optimal complexity · D14 timed recall · D30 monthly reassessment), and buttons `Nailed it` / `Struggled` / `Reset`. "Struggled" resets the cycle back to D3; "Nailed it" advances.
- **F-23 (P0)** Mastery levels: `New → Learning → Reviewing → Mastered` (Mastered after the D30 review passes).
- **F-24 (P0)** **Printable/exportable revision log** with the exact columns: `Plat/ID · Problem Name · Topic/Diff · Date/Time · Indep/Hint · Key Pattern & O(T/S) · Rev (3/7/14/30d) & Mastery`. Provide `Print` (print-optimised CSS) and `Export CSV`.
- **F-25 (P1)** Due-count badge on the nav item; optional browser Notification (with permission) and optional daily e-mail digest (only when logged in, P2).

### 6.3 Study plan and scheduling (roadmap §12, §13)
- **F-30 (P0)** Plan selector: **Beginner (20–25 wk)** or **Accelerated (12–16 wk)**, plus a **Start date**. Changeable anytime without losing progress.
- **F-31 (P0)** Timeline view of the §13 table: each module (Step 0, Phase 1–5) with start/end week and calendar dates derived from the start date. Show the current week, and mark each module as `Upcoming / In progress / Done / Behind schedule`.
- **F-32 (P0)** **Today** page: show today's day-of-week plan from the §12 table for the chosen plan (e.g. Monday: *Learn new step concepts + 2 LC Level A*), a checklist of those tasks, plus **auto-suggested concrete problems** (next unsolved mandatory problems in the current phase that match the task type: Level A/B/C, CF problem in the user's current rating band or "+100").
- **F-33 (P0)** **On-track indicator:** compare actual mandatory completion % against the expected % for the current week; show `Ahead / On track / Behind by N problems`. Expected % per week = linear interpolation across the module's week range.
- **F-34 (P1)** **Maintenance Mode** toggle (for exams/busy weeks): hides new-topic tasks and contests, and shows the 30-min/day plan (1 LC Daily Challenge or 1 spaced-repetition problem) without breaking the streak or marking the user "behind". Pausing shifts the timeline forward.
- **F-35 (P1)** Recommended daily study time banner per plan (Beginner 1.5–2.5 h/day; Accelerated 2.5–3.5 h/day) and a manual "hours studied today" log with weekly total chart.
- **F-36 (P2)** Export the plan to `.ics` calendar file.

### 6.4 Dashboard and gamification
- **F-40 (P0)** Widgets: overall progress ring; progress per phase (bar chart); LC vs CF split; Level A/B/C breakdown; difficulty distribution vs the roadmap target (**~20% Easy, 65% Medium, 15% Hard**); "Continue where you left off" button; "Due for revision" count; current plan/week.
- **F-41 (P0)** **Streak** (current and longest). A day counts if any problem status was changed to attempted/solved, or a revision was completed, or a maintenance task was done. Show a GitHub-style **activity heatmap** (last 365 days).
- **F-42 (P1)** **LeetCode profile milestones** from the roadmap: 150 → 300 → 500+ solved, 20+ contests, long-term Knight (1850+) / Guardian (2150+). Progress bars for each (based on user-entered totals, since this app tracks only roadmap problems; see F-62).
- **F-43 (P1)** **Codeforces rank milestones**: Newbie (<1200) → Pupil (1200–1399) → Specialist (1400–1599) → Expert (1600–1899) → Candidate Master (1900–2099). Display the current rank by the user's entered/synced rating, framed as "not guaranteed deadlines".
- **F-44 (P1)** Badges/achievements (e.g. "First solve", "Phase 1 complete", "7-day streak", "30-day streak", "Solved 10 independently in a row", "First CF contest", "All 13 data structures built"). Defined declaratively in `achievements.ts`.
- **F-45 (P2)** Weekly summary card ("This week: 14 solved, 3 revisions, 5 h").

### 6.5 Codeforces- and contest-specific
- **F-50 (P0)** **Rating ladder page** (roadmap §9): visualise the 6 stages (800–1000 → 1100–1200 → 1300–1400 → 1500–1600 → 1700–1900 → 2000+ optional) with count of roadmap CF problems solved in each band and a "what to focus on" description per stage.
- **F-51 (P0)** **Contest log:** add an entry (platform LC/CF, contest name, type: *Live / Virtual*, date, problems solved, rank, rating before/after, upsolved problems, notes). Line chart of rating over time. Counter toward "20+ contests" (LC) and "15+ rated/virtual contests" (readiness checklist).
- **F-52 (P1)** **Upsolve tracker:** after each contest entry, list "problems to upsolve" and show the reminder from the roadmap: *"Upsolve 1–2 problems above your contest solve count; use editorials only after 30+ min effort."* Each upsolve item is checkable.
- **F-53 (P1)** **Contest-constraint cheat sheet** widget (roadmap §17): N ≤ 20 → backtracking/bitmask; N ≤ 10³ → O(N²); N ≤ 2×10⁵ → O(N) or O(N log N); etc. Include a small interactive "enter N → suggested complexity" calculator.
- **F-54 (P2)** **Optional Codeforces handle sync:** the user enters their CF handle; the app calls the public Codeforces API (`user.status`, `user.info`, `user.rating`) from the client with caching and ≥2 s spacing between requests, then offers to auto-mark roadmap problems that have an accepted submission and to import rating history. Handle failures gracefully (CORS/rate-limit/offline). Never store a password or token. *(LeetCode has no official public API; do not scrape. Provide manual entry only.)*

### 6.6 Implementation Lab, assessments, checklist
- **F-60 (P0)** **Java From-Scratch Implementation Lab** (§15): 13 data structures, each as a card with: name, core operations and complexity, implementation focus, "common mistake" callout, and tracker fields: `Implemented`, `Dry-run done`, `Re-implemented from memory`, GitHub link, notes. Progress bar "x/13". Link each structure to the relevant roadmap step.
- **F-61 (P0)** **Phase-wise Mastery Assessments** (§16): five assessments with their exact criteria as checklists; each has a `Start timed attempt` countdown (75 min, 25 min, 90 min, etc. as specified), result (pass/fail), date, score notes. Gate: show "Recommended: complete the assessment before starting the next phase" (soft gate, never hard-locks).
- **F-62 (P1)** **Profile milestones inputs:** user manually enters their current LeetCode solved count, contests attended, CF rating, CF handle, and LC username; feeds F-42/F-43.
- **F-63 (P0)** **Final Interview and CP Readiness Checklist** (§18): six items with checkboxes, auto-checked where derivable (e.g. "Completed all 27 steps" from progress; "Built all 13 data structures" from the Lab; "15+ rated/virtual contests" from the contest log; "5 timed mock interviews" from the mock log). Derived items show *why* they're checked and can be manually overridden.
- **F-64 (P1)** **Mock Interview module** (§17): 45-minute protocol timer with phase prompts (Min 0–5 clarify · 5–15 brute force → optimal and complexity · 15–35 code · 35–45 dry run + edge cases), then a log entry (date, problem, self-rating, what went wrong, edge cases missed). Counts toward the "5 mock interviews" checklist item.

### 6.7 Reference content (static pages, searchable)
- **F-70 (P0)** Render **Step 0** (Java prerequisites: primitives vs wrappers/overflow, control flow/arrays/pass-by-value, OOP/generics/custom nodes/Comparator, recursion & call stack), the **Fast I/O template** (with a one-click **Copy** button), the **Asymptotic complexity & Java Collections table**, and the **Basic Mathematics table** (8 topics) as polished, readable pages with code blocks.
- **F-71 (P1)** Include the **DSU reference implementation** (Path Compression + Union by Size) with copy button.
- **F-72 (P1)** Each roadmap step's accordion links to the relevant reference sections where applicable (e.g. Step 9 → modulo/log notes, Step 22 → DSU code).

### 6.8 Data portability and settings
- **F-80 (P0)** **Export** all user data to JSON (versioned schema) and **Import** from JSON (validate with Zod, show a diff summary, offer `Merge` or `Replace`). Also **Export CSV** for the revision log and for the full problem-progress table.
- **F-81 (P0)** "Reset all progress" (type-to-confirm) and "Delete account and cloud data" (logged-in only).
- **F-82 (P1)** Settings: theme, default platform view, show/hide Optional problems, compact table density, week starts on Monday/Sunday, timezone, date format.
- **F-83 (P1)** Cross-tab sync using `BroadcastChannel` / `storage` event so two open tabs never diverge.

---

## 7. Authentication and storage architecture (critical)

### 7.1 Three modes, one codebase
1. **Guest / Local mode (default, no sign-up needed).** All data lives in the browser (`localStorage` + IndexedDB). A persistent, dismissible banner explains: *"Your progress is saved only in this browser. Sign in to back it up and use it on other devices."*
2. **Authenticated / Cloud mode.** Progress syncs to the database for the signed-in user.
3. **Hybrid (always on):** even when signed in, the local store is the fast, offline-first source of the UI; the cloud is synced in the background.

### 7.2 Storage adapter pattern (mandatory)
Define one interface and implement it twice so the rest of the app never knows which backend is active:

```ts
interface StorageAdapter {
  load(): Promise<UserState>;                       // full state
  saveProblem(p: ProblemProgress): Promise<void>;   // upsert one record
  saveMany(ps: ProblemProgress[]): Promise<void>;
  saveSettings(s: Settings): Promise<void>;
  saveEntity(kind: EntityKind, e: unknown): Promise<void>; // notes, contests, lab, etc.
  deleteEntity(kind: EntityKind, id: string): Promise<void>;
  exportAll(): Promise<ExportBundle>;
  importAll(b: ExportBundle, mode: 'merge' | 'replace'): Promise<void>;
  wipe(): Promise<void>;
}
class LocalStorageAdapter implements StorageAdapter {}
class SupabaseAdapter implements StorageAdapter {}   // used when authenticated
class SyncingAdapter implements StorageAdapter {}    // local-first, queues writes to remote
```

### 7.3 Local storage rules
- Namespaced keys: `dsa27:v1:<userId|guest>:progress`, `...:settings`, `...:plan`, `...:contests`, `...:lab`, `...:assessments`, `...:mocks`, `...:achievements`, `...:meta`. Notes and solution code go in **IndexedDB** (size-safe); lightweight status data in localStorage.
- Include `schemaVersion` with forward **migration functions** (`migrate(v1 → v2 …`).
- Debounced writes (300–500 ms), flush on `visibilitychange`/`beforeunload`.
- Handle `QuotaExceededError`: warn the user and offer export.
- Wrap all storage access in try/catch (private browsing, disabled storage) and fall back to in-memory state with a visible warning.
- Never store passwords or access tokens in localStorage. Use the auth provider's secure session handling.

### 7.4 Sync and conflict resolution
- Every record has `updatedAt` (ISO) and `deviceId`. **Per-record last-write-wins**; for set-like data (review history, contest log, activity days) **merge by union**.
- Offline write queue: mutations made while offline are queued and flushed on reconnect with exponential backoff. Show the sync pill state.
- **Guest → account migration (critical flow):** On first sign-up/sign-in, if guest data exists, show a dialog: *"We found progress on this device. Merge it into your account, replace account data, or keep separate?"* Default to **Merge** (union, newest wins). Keep a downloadable backup of the pre-merge local data.
- **Sign-out:** keep the user's local cache optional (checkbox "Clear local data on sign out", default ON on shared devices prompt).

### 7.5 Authentication
- Email + password (with email verification), password reset, **Google** and **GitHub** OAuth, magic-link optional.
- Protected routes: Dashboard/Roadmap etc. are *accessible in guest mode*; only `/profile` account actions and cloud features require login.
- Session persistence across refresh; auto-refresh tokens; graceful handling of expired sessions (keep local edits, prompt to re-auth).
- Rate-limit and validate forms (Zod), show inline errors, accessible labels, disable submit while pending.
- Account deletion removes all rows for that user (cascade).

### 7.6 Database schema (Supabase / Postgres) with Row Level Security
Provide a `supabase/migrations/0001_init.sql` file:

```sql
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique,
  lc_username text, cf_handle text,
  plan text check (plan in ('beginner','accelerated')) default 'beginner',
  plan_start date, maintenance_mode boolean default false,
  settings jsonb default '{}'::jsonb,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create table problem_progress (
  user_id uuid references auth.users on delete cascade,
  problem_id text,                       -- 'lc-1929' | 'cf-4A'
  status text check (status in ('todo','attempted','solved_hint','solved')) default 'todo',
  used_hint boolean default false, attempts int default 0, time_spent_sec int default 0,
  first_attempt_at timestamptz, solved_at timestamptz,
  bookmarked boolean default false,
  key_pattern text, complexity text,
  review_enrolled boolean default false, review_stage int default 0,   -- 0..4 => D0,D3,D7,D14,D30
  next_review_at date, mastery text default 'new',
  updated_at timestamptz default now(),
  primary key (user_id, problem_id)
);

create table problem_notes (
  user_id uuid references auth.users on delete cascade,
  problem_id text, note_md text, solution_code text, solution_lang text default 'java', github_url text,
  updated_at timestamptz default now(), primary key (user_id, problem_id)
);

create table review_events (id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade, problem_id text,
  stage int, outcome text check (outcome in ('nailed','struggled')), done_at timestamptz default now());

create table activity_days (user_id uuid references auth.users on delete cascade,
  day date, solved_count int default 0, reviews_count int default 0, minutes int default 0,
  primary key (user_id, day));

create table contests (id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade,
  platform text check (platform in ('lc','cf')), name text, kind text check (kind in ('live','virtual')),
  contest_date date, solved int, rank int, rating_before int, rating_after int,
  upsolve jsonb default '[]'::jsonb, notes text, updated_at timestamptz default now());

create table lab_progress (user_id uuid references auth.users on delete cascade, ds_key text,
  implemented boolean default false, dry_run boolean default false, from_memory boolean default false,
  github_url text, notes text, updated_at timestamptz default now(), primary key (user_id, ds_key));

create table assessment_results (id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade, phase int, checklist jsonb,
  passed boolean, duration_sec int, notes text, taken_at timestamptz default now());

create table mock_interviews (id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade, taken_at timestamptz default now(),
  problem text, self_rating int, went_wrong text, edge_cases_missed text);

create table checklist_overrides (user_id uuid references auth.users on delete cascade,
  item_key text, checked boolean, primary key (user_id, item_key));

-- RLS: enable on every table
alter table profiles enable row level security;  -- repeat for all tables
create policy "own rows" on problem_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- (write equivalent policies for every table; profiles uses auth.uid() = id)
```

Include a trigger to auto-create a `profiles` row on sign-up and an `updated_at` trigger.

---

## 8. Core TypeScript types (use as the shared contract)

```ts
type Platform = 'lc' | 'cf';
type Status = 'todo' | 'attempted' | 'solved_hint' | 'solved';
type Level = 'A' | 'B' | 'C';             // LC only
type Req = 'M' | 'O';

interface Problem {
  id: string;                 // 'lc-53' | 'cf-4A'
  platform: Platform;
  step: number;               // 1..27
  number?: number;            // LC number
  cfId?: string;              // '4A'
  title: string; slug?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';  // LC
  rating?: number;                           // CF
  level?: Level; req: Req;
  pattern: string; tags?: string[]; why?: string; url: string;
}

interface ProblemProgress {
  problemId: string; status: Status;
  usedHint: boolean; attempts: number; timeSpentSec: number;
  firstAttemptAt?: string; solvedAt?: string;
  bookmarked: boolean; keyPattern?: string; complexity?: string;
  review: { enrolled: boolean; stage: 0|1|2|3|4; nextReviewAt?: string; mastery: 'new'|'learning'|'reviewing'|'mastered'; history: {stage:number; outcome:'nailed'|'struggled'; at:string}[] };
  updatedAt: string;
}
```

---

## 9. Non-functional requirements

- **Performance:** Lighthouse ≥ 90 (Performance, Accessibility, Best Practices, SEO) on `/` and `/roadmap`. The roadmap table (≈237 rows) must stay smooth: memoised rows, virtualise only if needed, no layout thrash on checkbox toggle (**optimistic UI, <50 ms**).
- **Accessibility:** WCAG 2.1 AA. Semantic tables, labelled controls, focus management in drawers/dialogs, colour-contrast-safe badges (don't rely on colour alone), `prefers-reduced-motion` respected.
- **Responsive:** 360 px → 1920 px. Mobile-first.
- **Offline/PWA (P1):** installable PWA, service worker caches the static roadmap so the app works offline in guest mode.
- **Security & privacy:** RLS on all tables, input sanitisation for markdown (no raw HTML / XSS), CSP headers, no third-party trackers; if analytics are added, use a privacy-friendly, opt-in option. Include a short Privacy page stating exactly what is stored and where.
- **SEO:** metadata, OpenGraph image, sitemap; `/roadmap` is indexable, user pages are `noindex` unless public.
- **i18n-ready:** all UI strings in a dictionary file (English only for now).
- **Testing:** unit tests for progress math, spaced-repetition scheduler, streak calculation, expected-progress/on-track calculation, import/export + migration, storage adapters (with mocked localStorage failure). E2E (Playwright): (1) guest marks problems → reload → persists; (2) sign-up → guest data merge dialog → data appears; (3) revision flow D3 → D7.
- **Code quality:** strict TS, ESLint + Prettier, no `any`, small components, co-located tests, a clear `README.md` (setup, env vars, Supabase setup, how to add problems, how data versioning works, architecture diagram in Mermaid).

---

## 10. Suggested project structure

```
/src
  /app                 # Next.js routes (see section 5)
  /components          # ui/, roadmap/, revision/, dashboard/, lab/, contests/, layout/
  /data                # roadmap.ts, problems.ts, schedule.ts, lab.ts, assessments.ts, checklist.ts, reference.ts, achievements.ts
  /lib
    /storage           # StorageAdapter.ts, local.ts, supabase.ts, syncing.ts, migrations.ts, idb.ts
    /srs               # scheduler.ts (D0/D3/D7/D14/D30) + tests
    /plan              # timeline.ts, expectedProgress.ts + tests
    /stats             # progress.ts, streak.ts, heatmap.ts + tests
    /cf                # api.ts (optional handle sync)
    /links.ts          # url builders for LC/CF
  /store               # zustand stores
  /hooks
/supabase/migrations
/tests  /e2e
```

---

## 11. Build order (follow this sequence and keep the app runnable after each milestone)

1. **Scaffold** + theme + layout + navbar + data files + link builders + count-verification test.
2. **Roadmap page** (accordions, tables, filters, search) rendering static data.
3. **Local persistence** (adapter, status toggles, notes in IndexedDB, progress maths, URL-synced filters). *At this point, the app is fully usable in guest mode.*
4. Problem drawer (timer, notes, code, pattern/complexity).
5. Spaced-repetition engine + `/revision` + printable log + CSV export.
6. Plan selector + timeline + `/today` + on-track indicator + maintenance mode.
7. Dashboard (stats, charts, streak, heatmap, milestones, achievements).
8. Contests + rating ladder + upsolve tracker; Lab; Assessments + mock interviews; Checklist; Reference pages.
9. **Auth + Supabase adapter + sync + guest→account migration**.
10. Import/export, settings, cross-tab sync, PWA, polish, a11y pass, tests, README, deploy config.

---

## 12. Acceptance criteria (definition of done)

- [ ] App runs locally with `npm i && npm run dev` **with no env vars** and all P0 features work in Guest mode.
- [ ] 171 LeetCode + 66 Codeforces problems present, correctly grouped under Steps 1–27, with working outbound links (unit-tested URL builders).
- [ ] Marking, notes, timers, bookmarks and revision data survive page reload and browser restart.
- [ ] Sign-up, login, logout, password reset, and Google/GitHub OAuth work when Supabase env vars are provided; progress appears on a second device after login.
- [ ] Guest data merges into a new account without loss; conflicts resolve by newest `updatedAt`.
- [ ] Spaced repetition dates are exact (Day 3/7/14/30 from first attempt); due items show up on the correct day; "Struggled" resets to D3.
- [ ] Beginner/Accelerated timelines match §13 week ranges; the on-track indicator changes when the start date or progress changes.
- [ ] Revision log can be printed and exported to CSV with the exact 7 columns specified.
- [ ] JSON export → wipe → import restores identical state.
- [ ] Final checklist auto-derives from real progress and can be manually overridden.
- [ ] UI is responsive, dark/light, keyboard accessible, passes Lighthouse targets.
- [ ] README documents setup, architecture, data versioning, and "how to add a problem."

## 13. Out of scope

Scraping LeetCode, storing LC/CF passwords, built-in code execution/judging, AI tutoring, payments, social feeds. (A public read-only progress page is the only social feature, and it is P2.)

---
---

# APPENDIX A — Roadmap structure

**Title:** DSA in Java — 27-Step Mastery Roadmap (Beginner-to-Advanced Java Curriculum for SWE Interviews, LeetCode and Codeforces)

**Prerequisites (no problems; reference content only)**
- **Step 0: Java toolkit and complexity.** Primitives vs wrappers and overflow (`(long) a * b`), arrays and pass-by-value, OOP/generics/custom nodes/`Integer.compare` comparators, recursion and call stack (convert deep DFS to iterative), Fast I/O template, Big-O/Ω/Θ, auxiliary space, Java collections complexity table.
- **Basic Mathematics (8 topics):** Primes and Sieve, GCD and LCM, Modulo arithmetic, Binary exponentiation, Divisibility and factors, Digit manipulation, Logarithms, Permutations and combinations.

| Phase | Steps | Topics |
|---|---|---|
| 1 Foundations and Array Patterns | 1–9 | 1 Arrays and Matrices · 2 Hashing · 3 Strings · 4 Bit Manipulation · 5 Sorting · 6 Two Pointers · 7 Sliding Window · 8 Prefix Sum and Difference Arrays · 9 Binary Search |
| 2 Linear Data Structures | 10–12 | 10 Stacks · 11 Queues and Deques · 12 Linked Lists |
| 3 Recursion, Trees, Heaps and Tries | 13–18 | 13 Recursion · 14 Backtracking · 15 Binary Trees · 16 BST · 17 Heaps (PriorityQueue) · 18 Tries |
| 4 Graph Algorithms and Shortest Paths | 19–24 | 19 BFS · 20 DFS · 21 Topological Sort · 22 DSU · 23 Dijkstra (+ Bellman-Ford, Floyd-Warshall) · 24 MST (Kruskal/Prim) |
| 5 Greedy and Dynamic Programming | 25–27 | 25 Greedy · 26 1D DP · 27 2D DP |

**Core concepts per step (show in each accordion):**
1. Arrays: 1D/2D traversal, in-place mutation, Kadane, interval merging, matrix boundary/diagonal/spiral, 2D prefix sums, difference arrays.
2. Hashing: frequency counting, HashMap/HashSet, `int[26]`, prefix-frequency maps, collisions (chaining vs open addressing), load factor.
3. Strings: immutability and StringBuilder, frequency, palindrome expansion, pattern matching, KMP (LPS), rolling hash (Rabin-Karp).
4. Bits: operators, set/clear/toggle/check bit, XOR cancellation, Brian Kernighan, bitmask subset enumeration.
5. Sorting: Bubble/Selection/Insertion (stability), Merge sort (inversions), Quick sort and QuickSelect, Counting sort, Dutch National Flag, Comparator lambdas.
6. Two Pointers: converging pointers, fast/slow, 3Sum/4Sum extension.
7. Sliding Window: fixed, variable, frequency-map validity, atMost(K) − atMost(K−1), monotonic deque.
8. Prefix Sum: 1D, 2D (inclusion-exclusion), difference arrays, prefix sum + HashMap for negatives.
9. Binary Search: overflow-safe mid, lower/upper bound, first/last occurrence, rotated arrays, peak finding, BS on answer.
10. Stacks: LIFO with ArrayDeque, bracket matching, expression evaluation, monotonic stacks, histogram area.
11. Queues/Deques: FIFO, circular queue, ArrayDeque deque, monotonic deque.
12. Linked Lists: singly/doubly, dummy sentinels, in-place reversal, Floyd's tortoise-hare, DLL + HashMap for LRU.
13–14. Recursion and Backtracking: base cases, recursion trees, divide and conquer, binary exponentiation, Choose → Explore → Unchoose, pruning, deep copy `new ArrayList<>(path)`.
15–16. Trees and BST: DFS pre/in/post, BFS level order, height/diameter/balanced, LCA, path sums, serialization, BST invariants (inorder sorted, long bounds, O(H) insert/delete).
17–18. Heaps and Tries: binary heap, O(N) heapify, Top-K, K-way merge, two heaps for median, TrieNode[26].
19–24. Graphs: BFS/DFS on grids, multi-source BFS, flood fill, components, bipartite check; Kahn's and 3-colour DFS cycle detection; DSU with path compression + union by rank/size; Dijkstra with min-heap and stale-entry skipping, Bellman-Ford O(VE), Floyd-Warshall O(V³); Kruskal vs Prim.
25. Greedy: interval scheduling (sort by end), reachability, exchange arguments.
26–27. DP: mandatory 4-stage sequence **Recursion → Memoization → Tabulation → Space Optimization**; optional Tree DP and Bitmask DP (N ≤ 20).

Show a **"Four-stage DP mastery"** mini-checklist (4 checkboxes) on each Step 26 and 27 problem.

---

# APPENDIX B — Full problem dataset

**Format.** LeetCode rows: `Level | Number | Canonical title | Difficulty | Req (M=Mandatory, O=Optional) | Primary pattern`. Codeforces rows: `ID | Title | Rating | Tags`. Generate IDs and URLs per section 3. Where the roadmap PDF is attached, also import its "Why Solve This" column into the `why` field.

> Steps 13–18 and Step 12 have no Codeforces problems in the roadmap. Phase 4 and Phase 5 Codeforces problems are assigned to the closest step below.

### Step 1 — Arrays and Matrices
**LC**
A|1929|Concatenation of Array|Easy|M|Array indexing
A|1480|Running Sum of 1d Array|Easy|M|In-place accumulation
A|217|Contains Duplicate|Easy|M|Arrays / HashSet
A|1572|Matrix Diagonal Sum|Easy|M|2D Matrix / Diagonals
B|53|Maximum Subarray|Medium|M|Kadane's Algorithm
B|238|Product of Array Except Self|Medium|M|Prefix/Suffix products
B|56|Merge Intervals|Medium|M|Intervals / Sorting
B|54|Spiral Matrix|Medium|M|2D Matrix / Boundaries
B|48|Rotate Image|Medium|M|2D Matrix / In-place
B|73|Set Matrix Zeroes|Medium|O|2D Matrix / Markers
C|31|Next Permutation|Medium|M|Array / Greedy
C|41|First Missing Positive|Hard|M|Cyclic Sort / In-place

**CF**
4A|Watermelon|800|brute force, math
231A|Team|800|brute force, greedy
263A|Beautiful Matrix|800|implementation
158A|Next Round|800|implementation
1915C|Can I Square?|800|implementation, math
1850D|Balanced Round|900|greedy, sortings
1899C|Yarik and Array|1100|dp, greedy
1914D|Three Activities|1200|greedy, implementation

### Step 2 — Hashing
**LC**
A|1|Two Sum|Easy|M|HashMap / Complement
A|242|Valid Anagram|Easy|M|Frequency array
A|383|Ransom Note|Easy|M|Frequency counting
A|205|Isomorphic Strings|Easy|M|Bijective mapping
B|49|Group Anagrams|Medium|M|HashMap / Canonical key
B|347|Top K Frequent Elements|Medium|M|HashMap / Bucket Sort
B|128|Longest Consecutive Sequence|Medium|M|HashSet / Sequence start
B|36|Valid Sudoku|Medium|M|HashSet / 2D indexing
B|454|4Sum II|Medium|O|Meet-in-the-middle
C|380|Insert Delete GetRandom O(1)|Medium|M|HashMap + ArrayList
C|992|Subarrays with K Different Integers|Hard|O|HashMap / Sliding Window

**CF**
4C|Registration System|1300|data structures, hashing
520A|Pangram|800|implementation, strings
1692A|Marathon|800|implementation
1703B|ICPC Balloons|800|data structures
1742C|Stripes|900|implementation
1832B|Maximum Sum|1100|sortings, two pointers
1915E|Romantic Glasses|1300|data structures, math

### Step 3 — Strings
**LC**
A|125|Valid Palindrome|Easy|M|Two Pointers / ASCII
A|14|Longest Common Prefix|Easy|M|String scanning
A|28|Find the Index of the First Occurrence in a String|Easy|M|Pattern Matching / KMP
A|13|Roman to Integer|Easy|O|String parsing
B|151|Reverse Words in a String|Medium|M|StringBuilder / Parsing
B|5|Longest Palindromic Substring|Medium|M|Expand around center
B|647|Palindromic Substrings|Medium|M|Expand around center
B|8|String to Integer (atoi)|Medium|O|State machine / Overflow
C|686|Repeated String Match|Medium|O|Rabin-Karp / KMP
C|214|Shortest Palindrome|Hard|O|KMP / Rolling Hash

**CF**
71A|Way Too Long Words|800|strings
112A|Petya and Strings|800|strings
118A|String Task|1000|implementation, strings
58A|Chat room|1000|greedy, strings
1791C|Prepend and Append|800|strings, two pointers
126B|Password|1700|strings, hashing, KMP

### Step 4 — Bit Manipulation
**LC**
A|136|Single Number|Easy|M|XOR cancellation
A|191|Number of 1 Bits|Easy|M|Brian Kernighan
A|338|Counting Bits|Easy|M|Bits / 1D DP
A|268|Missing Number|Easy|M|XOR / Math
A|231|Power of Two|Easy|M|Bit check
B|371|Sum of Two Integers|Medium|M|Half-adder logic
B|137|Single Number II|Medium|M|Bit counting mod 3
B|260|Single Number III|Medium|M|Rightmost set bit
B|201|Bitwise AND of Numbers Range|Medium|O|Common bit prefix
C|421|Maximum XOR of Two Numbers in an Array|Medium|O|Bitwise Trie / HashSet

**CF**
579A|Raising Bacteria|1000|bitmasks
1527A|And Then There Were K|800|bitmasks
1097B|Petr and a Combination Lock|1200|bitmasks, brute force
1602C|Array Elimination|1300|bitmasks, math
1516B|AGAGA XOOORRR|1500|bitmasks, greedy

### Step 5 — Sorting
**LC**
A|88|Merge Sorted Array|Easy|M|Merge step / Backward
A|977|Squares of a Sorted Array|Easy|M|Sorting / Two Pointers
A|169|Majority Element|Easy|M|Sorting / Boyer-Moore
B|75|Sort Colors|Medium|M|Dutch National Flag
B|912|Sort an Array|Medium|M|Merge Sort / Heap Sort
B|179|Largest Number|Medium|M|Custom Comparator
B|215|Kth Largest Element in an Array|Medium|M|QuickSelect / Heap
C|493|Reverse Pairs|Hard|M|Merge Sort / Counting
C|315|Count of Smaller Numbers After Self|Hard|O|Merge Sort / Index map

**CF**
339A|Helpful Maths|800|sortings, strings
405A|Gravity Flip|900|sortings, greedy
230A|Dragons|1000|greedy, sortings
492B|Vanya and Lanterns|1200|sortings, binary search
451B|Sort the Array|1300|sortings, implementation

### Step 6 — Two Pointers
**LC**
A|283|Move Zeroes|Easy|M|Same-direction pointers
A|26|Remove Duplicates from Sorted Array|Easy|M|Read/Write pointers
A|344|Reverse String|Easy|M|Opposite pointers
B|167|Two Sum II - Input Array Is Sorted|Medium|M|Converging pointers
B|15|3Sum|Medium|M|Sorting + Two Pointers
B|11|Container With Most Water|Medium|M|Greedy + Two Pointers
B|881|Boats to Save People|Medium|O|Greedy + Two Pointers
C|42|Trapping Rain Water|Hard|M|Two Pointers / Prefix Max

**CF**
381A|Sereja and Dima|800|greedy, two pointers
1462A|Favorite Sequence|800|two pointers
279B|Books|1400|two pointers, binary search
1354B|Ternary String|1200|two pointers, strings
1692E|Binary Deque|1200|two pointers, binary search

### Step 7 — Sliding Window
**LC**
A|121|Best Time to Buy and Sell Stock|Easy|M|Running min / Window
A|643|Maximum Average Subarray I|Easy|M|Fixed window
B|3|Longest Substring Without Repeating Characters|Medium|M|Variable window / Map
B|424|Longest Repeating Character Replacement|Medium|M|Window / Max freq
B|567|Permutation in String|Medium|M|Fixed window / Freq
B|1004|Max Consecutive Ones III|Medium|M|Variable window
B|209|Minimum Size Subarray Sum|Medium|M|Shrinking window
C|76|Minimum Window Substring|Hard|M|Window / Freq Map
C|239|Sliding Window Maximum|Hard|M|Monotonic Deque

**CF**
1690D|Black and White Stripe|1000|two pointers, prefix
363B|Fence|1100|dp, brute force
1341B|Nastya and Door|1300|two pointers, greedy
1790D|Matryoshkas|1200|data structures, greedy

### Step 8 — Prefix Sum and Difference Arrays
**LC**
A|303|Range Sum Query - Immutable|Easy|M|1D Prefix Sum
A|724|Find Pivot Index|Easy|M|Prefix / Total sum
B|560|Subarray Sum Equals K|Medium|M|Prefix Sum + HashMap
B|525|Contiguous Array|Medium|M|Prefix Sum + HashMap
B|974|Subarray Sums Divisible by K|Medium|M|Prefix Mod + HashMap
B|304|Range Sum Query 2D - Immutable|Medium|M|2D Prefix Sum
B|1109|Corporate Flight Bookings|Medium|M|Difference Array
C|1074|Number of Submatrices That Sum to Target|Hard|O|2D Prefix + HashMap

**CF**
433B|Kuriyama Mirai's Stones|1200|dp, sortings
816B|Karen and Coffee|1400|data structures, prefix
276C|Little Girl and Maximum Sum|1500|greedy, sortings
1398C|Good Subarrays|1600|data structures, math

### Step 9 — Binary Search
**LC**
A|704|Binary Search|Easy|M|Standard BS
A|35|Search Insert Position|Easy|M|Lower Bound
A|69|Sqrt(x)|Easy|M|BS on Answer
B|34|Find First and Last Position of Element in Sorted Array|Medium|M|Lower & Upper Bound
B|74|Search a 2D Matrix|Medium|M|Flattened 2D BS
B|153|Find Minimum in Rotated Sorted Array|Medium|M|Rotated BS
B|33|Search in Rotated Sorted Array|Medium|M|Rotated BS
B|875|Koko Eating Bananas|Medium|M|BS on Answer
B|1011|Capacity To Ship Packages Within D Days|Medium|M|BS on Answer
C|410|Split Array Largest Sum|Hard|M|BS on Answer
C|4|Median of Two Sorted Arrays|Hard|O|Partition BS

**CF**
706B|Interesting drink|1100|binary search, sortings
474B|Worms|1200|binary search
1613C|Poisoned Dagger|1200|binary search
670D1|Magic Powder - 1|1400|binary search, greedy
371C|Hamburgers|1600|binary search, brute force

### Step 10 — Stacks
**LC**
A|20|Valid Parentheses|Easy|M|Stack matching
A|496|Next Greater Element I|Easy|M|Monotonic Stack + Map
B|155|Min Stack|Medium|M|Auxiliary state stack
B|150|Evaluate Reverse Polish Notation|Medium|M|Expression parsing
B|739|Daily Temperatures|Medium|M|Monotonic Stack
B|735|Asteroid Collision|Medium|M|Simulation Stack
B|853|Car Fleet|Medium|O|Sorting + Stack
C|84|Largest Rectangle in Histogram|Hard|M|Monotonic Stack
C|224|Basic Calculator|Hard|O|Expression Stack

**CF**
158C|Cd and pwd commands|1400|data structures, implementation
343B|Alternating Current|1600|data structures, greedy
5C|Longest Regular Bracket Sequence|1900|data structures, dp

### Step 11 — Queues and Deques
**LC**
A|232|Implement Queue using Stacks|Easy|M|Two Stacks
A|225|Implement Stack using Queues|Easy|M|Single Queue rotation
A|933|Number of Recent Calls|Easy|M|Time-window Queue
B|622|Design Circular Queue|Medium|M|Ring buffer
B|649|Dota2 Senate|Medium|O|Two Queues / Greedy
C|862|Shortest Subarray with Sum at Least K|Hard|O|Prefix Sum + Monotonic Deque

**CF**
266B|Queue at the School|800|implementation
1579E1|Permutation Minimization by Deque|1000|greedy, data structures
1180C|Valeriy and Deque|1500|data structures, implementation

### Step 12 — Linked Lists
**LC**
A|206|Reverse Linked List|Easy|M|Pointer reversal
A|21|Merge Two Sorted Lists|Easy|M|Dummy node
A|141|Linked List Cycle|Easy|M|Fast/Slow pointers
A|876|Middle of the Linked List|Easy|M|Fast/Slow pointers
B|19|Remove Nth Node From End of List|Medium|M|Fixed-gap pointers
B|143|Reorder List|Medium|M|Mid + Reverse + Merge
B|138|Copy List with Random Pointer|Medium|M|HashMap / Interweaving
B|146|LRU Cache|Medium|M|DLL + HashMap
C|23|Merge k Sorted Lists|Hard|M|Min-Heap / Divide and Conquer
C|25|Reverse Nodes in k-Group|Hard|M|Group pointer wiring

### Step 13 — Recursion
**LC**
A|509|Fibonacci Number|Easy|M|Recursion tree
B|50|Pow(x, n)|Medium|M|Binary Exponentiation

### Step 14 — Backtracking
**LC**
B|22|Generate Parentheses|Medium|M|Backtracking / Pruning
B|78|Subsets|Medium|M|Backtracking
B|39|Combination Sum|Medium|M|Backtracking
B|46|Permutations|Medium|M|Backtracking / Visited
B|79|Word Search|Medium|M|Grid Backtracking
B|131|Palindrome Partitioning|Medium|O|Backtracking / Strings
C|51|N-Queens|Hard|M|Constraint Backtracking
C|37|Sudoku Solver|Hard|O|Constraint Backtracking

### Step 15 — Binary Trees
**LC**
A|104|Maximum Depth of Binary Tree|Easy|M|Tree DFS
A|226|Invert Binary Tree|Easy|M|Tree DFS
A|543|Diameter of Binary Tree|Easy|M|Tree DFS / Global max
B|102|Binary Tree Level Order Traversal|Medium|M|Tree BFS
B|236|Lowest Common Ancestor of a Binary Tree|Medium|M|Tree DFS
B|105|Construct Binary Tree from Preorder and Inorder Traversal|Medium|M|Tree + HashMap
C|124|Binary Tree Maximum Path Sum|Hard|M|Tree DFS / DP
C|297|Serialize and Deserialize Binary Tree|Hard|M|Preorder / BFS

### Step 16 — Binary Search Trees
**LC**
A|700|Search in a Binary Search Tree|Easy|M|BST Search
B|98|Validate Binary Search Tree|Medium|M|BST Bounds
B|230|Kth Smallest Element in a BST|Medium|M|BST Inorder
B|450|Delete Node in a BST|Medium|M|BST Mutation

### Step 17 — Heaps (PriorityQueue)
**LC**
A|703|Kth Largest Element in a Stream|Easy|M|Min-Heap (size K)
A|1046|Last Stone Weight|Easy|M|Max-Heap
B|973|K Closest Points to Origin|Medium|M|Max-Heap / Comparator
B|621|Task Scheduler|Medium|M|Max-Heap + Queue
C|295|Find Median from Data Stream|Hard|M|Two Heaps

### Step 18 — Tries
**LC**
B|208|Implement Trie (Prefix Tree)|Medium|M|Trie
B|211|Design Add and Search Words Data Structure|Medium|M|Trie + DFS
C|212|Word Search II|Hard|M|Trie + Grid Backtrack

### Step 19 — BFS
**LC**
B|200|Number of Islands|Medium|M|Grid BFS / DFS
B|994|Rotting Oranges|Medium|M|Multi-Source BFS
C|127|Word Ladder|Hard|M|Implicit Graph BFS
**CF**
520B|Two Buttons|1400|bfs, greedy, graphs

### Step 20 — DFS
**LC**
B|133|Clone Graph|Medium|M|DFS + HashMap
B|417|Pacific Atlantic Water Flow|Medium|M|Reverse Multi-DFS
**CF**
500A|New Year Transportation|1000|dfs, graphs
580C|Kefa and Park|1500|dfs, trees

### Step 21 — Topological Sort
**LC**
B|207|Course Schedule|Medium|M|Topo Sort / Cycle
B|210|Course Schedule II|Medium|M|Topo Sort
**CF**
510C|Fox And Names|1600|graphs, topo sort

### Step 22 — DSU / Union-Find
**LC**
B|547|Number of Provinces|Medium|M|DSU / Adjacency Matrix
B|684|Redundant Connection|Medium|M|DSU Cycle Detection
B|721|Accounts Merge|Medium|O|DSU + HashMap
**CF**
1167C|News Distribution|1400|dsu, dfs

### Step 23 — Dijkstra and Advanced Shortest Paths
**LC**
B|743|Network Delay Time|Medium|M|Dijkstra
B|787|Cheapest Flights Within K Stops|Medium|M|Bellman-Ford / BFS
B|1631|Path With Minimum Effort|Medium|M|Minimax Dijkstra
**CF**
20C|Dijkstra?|1900|graphs, shortest paths

### Step 24 — Minimum Spanning Tree
**LC**
B|1584|Min Cost to Connect All Points|Medium|M|Prim / Kruskal MST

### Step 25 — Greedy
**LC**
B|55|Jump Game|Medium|M|Greedy reachability
B|45|Jump Game II|Medium|M|Greedy BFS-like
B|134|Gas Station|Medium|M|Greedy reset
B|435|Non-overlapping Intervals|Medium|M|Interval Greedy
**CF**
996A|Hit the Lottery|800|dp, greedy

### Step 26 — 1D DP
**LC**
A|70|Climbing Stairs|Easy|M|1D DP
B|198|House Robber|Medium|M|1D DP (Take/Skip)
B|322|Coin Change|Medium|M|Unbounded Knapsack
B|300|Longest Increasing Subsequence|Medium|M|1D DP / Patience BS
B|139|Word Break|Medium|M|1D DP + HashSet
**CF**
189A|Cut Ribbon|1300|dp, brute force
455A|Boredom|1500|dp
698A|Vacations|1400|dp
1195C|Basketball Exercise|1400|dp

### Step 27 — 2D DP
**LC**
B|62|Unique Paths|Medium|M|Grid 2D DP
B|1143|Longest Common Subsequence|Medium|M|Two-String 2D DP
B|416|Partition Equal Subset Sum|Medium|M|0/1 Knapsack
B|72|Edit Distance|Medium|M|Two-String 2D DP
C|312|Burst Balloons|Hard|O|Interval DP
*(Step 27 has no dedicated CF set; Step 26 CF problems are DP-general. Optional extensions: Tree DP, Bitmask DP for N ≤ 20.)*

---

# APPENDIX C — Schedules and timelines

### C.1 Weekly schedule (show on `/today`, key by plan and weekday)

| Day | Beginner (20–25 wk) | Accelerated (12–16 wk) |
|---|---|---|
| Monday | Learn new step concepts + 2 LC Level A | Learn new step + 2 LC Level B + 1 CF |
| Tuesday | 2 LC Level A/B + Java DS implementation | 3 LC Level B/C (timed 35 min each) |
| Wednesday | 2–3 Codeforces problems (current rating band) | 3 Codeforces problems (target +100 rating) |
| Thursday | Learn subtopic / Java API + 2 LC Level B | From-scratch DS coding + 2 LC Level B/C |
| Friday | 2 LC Level B + 3-day spaced revision | LC Virtual Contest or 2 Hard/Med-Hard LC |
| Saturday | Codeforces Div. 3/2 Contest (or Virtual) | LC Biweekly + Codeforces Contest / Virtual |
| Sunday | Upsolve 1–2 CF problems + weekly tracker review | LC Weekly Contest + Upsolve + 7/14-day revision |

Study time: Beginner 1.5–2.5 h/day (12–16 h/wk); Accelerated 2.5–3.5 h/day (18–24 h/wk). **Maintenance Mode:** 30 min/day (1 LC Daily Challenge or 1 spaced-repetition revision problem); drop new topics and contests.

### C.2 Timelines (§13)

| Module | Beginner (20–25 wk) | Accelerated (12–16 wk) |
|---|---|---|
| Step 0: Java, Complexity, Basic Math | Weeks 1–2 | Week 1 |
| Phase 1 (Steps 1–9) | Weeks 3–8 | Weeks 2–4 |
| Phase 2 (Steps 10–12) | Weeks 9–11 | Weeks 5–6 |
| Phase 3 (Steps 13–18) | Weeks 12–16 | Weeks 7–9 |
| Phase 4 (Steps 19–24) | Weeks 17–20 | Weeks 10–12 |
| Phase 5 (Steps 25–27) + Mock Prep | Weeks 21–25 | Weeks 13–16 |

### C.3 Spaced repetition (§14)
Apply to every problem not solved cleanly within 30 minutes: **Day 0** first attempt → **Day 3** re-solve from blank editor → **Day 7** verify optimal complexity → **Day 14** timed recall → **Day 30** monthly reassessment.

---

# APPENDIX D — Codeforces rating progression (§9) and profile milestones (§10–11)

1. **Stage 1: 800–1000** — implementation, math, fast I/O
2. **Stage 2: 1100–1200** — greedy, sorting, basic binary search (pattern fluency)
3. **Stage 3: 1300–1400** — two pointers, prefix sums, basic DP/graphs (consistency)
4. **Stage 4: 1500–1600** — multi-concept problems, DSU, Dijkstra, state DP
5. **Stage 5: 1700–1900** — only after strong foundations
6. **Stage 6: 2000+** — optional expert material

Note shown in UI: *"LeetCode difficulty ≠ Codeforces rating; they test different skills."* Also: *"Never copy-paste solutions to inflate counts; prioritise independent solving and rated contest participation."*

**LeetCode milestones:** 150 → 300 → 500+ solved (target mix ~20% Easy / 65% Medium / 15% Hard); 20+ contests; long-term Knight (1850+) / Guardian (2150+). Habits: 1–2 topic problems daily + Daily Challenge, weekly and biweekly contests, personal GitHub solution archive with complexity notes.
**Codeforces ranks:** Newbie (<1200) → Pupil (1200–1399) → Specialist (1400–1599) → Expert (1600–1899) → Candidate Master (1900–2099). Habits: Div. 3 / Div. 2 contests or virtuals; upsolve 1–2 problems above contest solve count using editorials only after 30+ min effort.

---

# APPENDIX E — Implementation Lab (13 data structures, §15)

| # | Data structure | Core ops and complexity | Focus / common mistake |
|---|---|---|---|
| 1 | Dynamic Array | add O(1) amortised, get O(1) | Double capacity when `size == cap`. Mistake: forgetting to copy old elements; shrinking too eagerly. |
| 2 | Singly Linked List | addFirst/Last O(1), remove O(1)/O(N) | Dummy head/tail sentinels. Mistake: losing `next` before rewiring. |
| 3 | Doubly Linked List | same as above | Same as above; wire both `prev` and `next`. |
| 4 | Stack | push/pop O(1) | LIFO via array or list. |
| 5 | Queue | offer/poll O(1) | FIFO. |
| 6 | Circular Queue | offer/poll O(1) | `(idx + 1) % cap` and track `count`. Mistake: confusing full vs empty when `front == rear`. |
| 7 | HashMap basics | put/get O(1) avg | Array of linked-list buckets; `index = (key.hashCode() & 0x7fffffff) % cap`; rehash at load factor 0.75. |
| 8 | Binary Tree | traversals O(N) | Iterative inorder/preorder with a stack. |
| 9 | BST | ops O(H) | BST delete: 0, 1, 2 children cases. |
| 10 | Min and Max Heap | push/pop O(log N), heapify O(N) | Parent `(i-1)/2`, children `2i+1`, `2i+2`; dry-run siftUp/siftDown. |
| 11 | Graph (List and Matrix) | add edge O(1), neighbours O(deg) | `List<List<int[]>>` for weighted. Mistake: adding only one direction for undirected graphs. |
| 12 | Trie | insert/search O(L) | `TrieNode[26]` + `isEnd`. Mistake: returning true on prefix match when full word was requested. |
| 13 | Disjoint Set Union | find/union O(α(N)) | Path compression + union by rank/size. Mistake: comparing `x == y` instead of `find(x) == find(y)`. |

---

# APPENDIX F — Phase-wise Mastery Assessments (§16)

1. **End of Phase 1 (75 min):** 3 unseen LeetCode Mediums (Sliding Window, Prefix Sum, Binary Search on Answer) + 2 Codeforces 1100–1200 problems cleanly.
2. **End of Phase 2 (25 min LRU):** Implement LRU Cache from scratch in 25 minutes without hints + 1 Monotonic Stack Medium + 1 Linked List pointer-manipulation Medium.
3. **End of Phase 3 (90 min):** 1 Backtracking Medium + 1 Tree DFS/LCA Medium + 1 Heap/Trie Medium, with zero NullPointerException bugs.
4. **End of Phase 4:** Implement Kahn's Topo Sort, DSU, and Dijkstra from memory + solve 2 unseen Graph Mediums (1 grid BFS/DFS, 1 weighted/dependency graph).
5. **End of Phase 5:** Convert 2 unseen DP problems through all 4 stages (Recursion → Memoization → Tabulation → Space Optimization) + solve 1 Codeforces 1400+ DP/Greedy problem.

---

# APPENDIX G — Mock interview and contest strategy (§17) and final checklist (§18)

**45-minute interview protocol:** Min 0–5 clarify constraints, edge cases, input sizes · Min 5–15 state brute force, derive optimal, confirm O(T)/O(S) · Min 15–35 write clean, modular Java while narrating · Min 35–45 dry-run with a small example + edge cases (empty, single element, duplicates, overflow).

**Timed contests:** read constraints first. N ≤ 20 → backtracking/bitmask; N ≤ 10³ → O(N²); N ≤ 2×10⁵ → O(N) or O(N log N). Never stay stuck on one problem for 40 minutes without checking the next. Always upsolve immediately after the contest.

**Final readiness checklist (6 items):**
1. Can analyse time/space complexity (including recursion stack) of any Java solution on sight.
2. Fluent with `ArrayDeque`, `PriorityQueue`, `HashMap`, `TreeMap`, `StringBuilder`, and Fast I/O.
3. Completed all 27 steps, including mandatory LeetCode Level A/B/C and rated Codeforces sets. *(auto-derived)*
4. Built all 13 core data structures from scratch in Java without reference code. *(auto-derived from Lab)*
5. Active, consistent LeetCode and Codeforces profiles with 15+ rated/virtual contests completed. *(auto-derived from contest log)*
6. Completed at least 5 timed mock interviews practising verbal explanation and manual dry runs. *(auto-derived from mock log)*

---

# APPENDIX H — Reference content to render on `/reference`

Include (verbatim in substance, formatted nicely, each code block with a Copy button):

- **Fast I/O template (Java):** `BufferedReader` + `StringTokenizer` + `StringBuilder` main skeleton with `t` test cases. Explain why `Scanner` + repeated `System.out.println` causes TLE for N ≥ 10⁵.
- **DSU reference** (path compression + union by size):

```java
class DSU {
    int[] parent, size;
    DSU(int n) {
        parent = new int[n]; size = new int[n];
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }
    int find(int x) { return parent[x] == x ? x : (parent[x] = find(parent[x])); }
    boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra; size[ra] += size[rb];
        return true;
    }
}
```

- **Java collections complexity table:** ArrayList, StringBuilder, HashMap/HashSet, TreeMap/TreeSet, ArrayDeque, PriorityQueue, Arrays.sort (with notes: `remove(0)` is O(N); prefer `ArrayDeque` over `Stack`/`LinkedList`; `PriorityQueue.remove(obj)` is O(N); dual-pivot quicksort can be hacked on CF, so shuffle or use `Integer[]`).
- **Math table (8 topics):** Primes and Sieve (O(N log log N)), GCD/LCM (divide by gcd before multiplying), Modulo (`((a - b) % M + M) % M`, M = 10⁹+7), Binary exponentiation and Fermat inverse, Divisibility (iterate to √n, avoid double-counting perfect squares), Digit manipulation (check overflow before `rev * 10 + digit`), Logarithms (`31 - Integer.numberOfLeadingZeros(n)`), Permutations/Combinations (precompute factorials and inverse factorials mod 10⁹+7).
- **Core Java gotchas:** cast to `long` before multiplying ints; use `Integer.compare(a, b)` not `a - b`; default thread stack supports ~5,000–10,000 frames, so convert deep DFS to iterative or use a larger-stack thread; prefer `int[]` over `ArrayList<Integer>` in tight loops.

---

**End of prompt. Build the complete application now, following sections 1–13, and use the appendices as the data source.**
