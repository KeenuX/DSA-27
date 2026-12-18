# DSA in Java — 27-Step Mastery Roadmap Tracker

An interactive, offline-first progress tracker for the **DSA in Java — 27-Step Mastery Roadmap** (SWE Technical Interviews, LeetCode, and Codeforces).

## Key Features

- **Complete Curriculum Dataset (`src/data/`)**: All **28 steps (Step 0–27)** across 5 phases, **171 LeetCode problems** (Levels A/B/C, Mandatory/Optional), **66 rated Codeforces problems**, PDF *"Why Solve This"* insights, **13 Java From-Scratch Lab structures**, **5 Phase Mastery Assessments**, **8 Basic Math topics**, and **6 Final Readiness Checklist** items.
- **Zero-Setup Guest Mode + Optional Cloud Sync**: Runs 100% locally in the browser using `localStorage` + `IndexedDB` (for Markdown notes and solution code) with zero environment variables required. Optional Supabase Auth + Postgres RLS syncs across devices and offers a Guest → Account merge modal on sign-in.
- **Spaced Repetition Engine (`D0 → D3 → D7 → D14 → D30`)**: Auto-enrolls problems solved with hints, taking >30 minutes, or starred `★`. Includes `Due today / Overdue / Upcoming / Mastered` queues, `Nailed it` / `Struggled` (resets to D3) actions, printable 7-column log, and CSV export.
- **Dual Study Timelines & Maintenance Mode**: Switch between **Beginner (20–25 wk)** and **Accelerated (12–16 wk)** plans, track daily weekday tasks, view linear on-track status, pause during exam weeks with Maintenance Mode, and export `.ics` calendar milestones.
- **Contests, CF Rating Ladder, Lab, Assessments & Reference**: 6-stage CF ladder (`800` to `2000+`), contest log + rating chart + upsolve tracker, interactive constraint complexity calculator, optional public Codeforces handle sync, 45-min mock interview timer, Fast I/O & DSU copyable templates.

## Sensible Design Decisions

1. **Offline-first Guest Mode by default**: No login wall blocks the tracker; `SyncingAdapter` wraps `LocalStorageAdapter` + optional `SupabaseAdapter` so every UI action updates optimistically (<50 ms) and queues remote writes with exponential backoff.
2. **Canonical LeetCode titles & verified slugs**: Canonical LeetCode problem titles (with explicit slug overrides for exceptions like `powx-n`, `sqrtx`, and `insert-delete-getrandom-o1`) ensure all 171 LeetCode links resolve accurately while preserving the PDF's exact *"Why Solve This"* guidance.
3. **Client-side Codeforces public API sync**: Uses `codeforces.com/api` with 5-minute response caching and ≥2.1s request spacing; LeetCode provides no official public API, so LeetCode totals are entered manually on `/profile`.

## Architecture

```mermaid
flowchart LR
  UI[Next.js App Router UI] --> Store[Zustand Store + BroadcastChannel]
  Store --> Sync[SyncingAdapter]
  Sync --> Local[LocalStorageAdapter]
  Local --> LS[(localStorage: dsa27:v1:*)]
  Local --> IDB[(IndexedDB: Notes & Code)]
  Sync -. Optional Cloud .-> Supa[SupabaseAdapter]
  Supa -. RLS Postgres .-> DB[(Supabase Postgres)]
```

## Quick Start (Local / Guest Mode)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No environment variables are required.

## Optional Supabase Cloud Setup

1. Copy `.env.example` to `.env.local`:
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
2. Run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) in the Supabase SQL Editor. This creates all 10 tables, `updated_at` triggers, auto-profile trigger on sign-up, and Row Level Security (RLS) policies.
3. Enable Email/Password, Google, and GitHub providers in Supabase Auth and add `http://localhost:3000/auth/callback` (and your production URL) to Redirect URLs.

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint check
- `npm test` — Run Vitest unit & dataset verification tests
- `npm run test:e2e` — Run Playwright E2E critical flow tests

## Data Versioning & How to Add a Problem

- **Stable IDs**: LeetCode problems use `lc-<number>` (e.g. `lc-53`) and Codeforces problems use `cf-<contest><index>` (e.g. `cf-670D1`). Never change an existing problem's `id`.
- **Adding a problem**: Add an entry using `lc(...)` or `cf(...)` in `src/data/problems.ts`, bump `DATA_VERSION` in `src/data/roadmap.ts`, and update expected counts in `src/data/__tests__/dataset.test.ts`.
- **Schema migrations**: User state carries `schemaVersion` (`SCHEMA_VERSION = 1` in `src/lib/storage/migrations.ts`). Add forward transformations inside `migrateState()` whenever stored shapes evolve.
