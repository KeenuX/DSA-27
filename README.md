<div align="center">

<img src="public/icon.svg" alt="DSA 27-Step Logo" width="72" height="72" />

# DSA 27-Step — Mastery Roadmap Tracker

**An offline-first, full-stack progress tracker for the 27-Step Java DSA & Competitive Programming Curriculum.**  
Built for SWE interview prep, LeetCode consistency, and Codeforces progression — zero login required to start, optional Supabase cloud sync when you want it.

<p>
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-0e0e10?style=flat-square&logo=nextdotjs&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-0e0e10?style=flat-square&logo=react&logoColor=61dafb" />
  <img alt="TypeScript Strict" src="https://img.shields.io/badge/TypeScript-Strict-0e0e10?style=flat-square&logo=typescript&logoColor=3178c6" />
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind_CSS-v4-0e0e10?style=flat-square&logo=tailwindcss&logoColor=38bdf8" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Auth_%26_RLS-0e0e10?style=flat-square&logo=supabase&logoColor=3ecf8e" />
  <img alt="Vitest" src="https://img.shields.io/badge/Tests-Vitest_%2B_Playwright-0e0e10?style=flat-square&logo=vitest&logoColor=ffa116" />
</p>

[Features](#-feature-spotlights) · [Themes](#-crafted-themes) · [Architecture](#-architecture) · [Quick Start](#-quick-start) · [Cloud Setup](#-optional-supabase-cloud-setup) · [Routes & API](#-routes--api-map)

</div>

---

## At a Glance

| Curriculum & Platform | Count |
| --- | ---: |
| Roadmap Steps (Step 0 prerequisites → Step 27 2D DP) | **28** |
| Phases (Foundations → Greedy & DP) | **5** |
| LeetCode Problems (Levels A/B/C, Mandatory & Optional) | **171** |
| Codeforces Problems (Rated `800` → `2000+`) | **66** |
| Java From-Scratch Lab Data Structures | **13** |
| Phase Mastery Assessments + Mock Interview Protocol | **5** |
| Basic Math Reference Topics | **8** |
| Final Interview & CP Readiness Checklist Items | **6** |
| Curated Color Themes (Dual Light & Dark Modes) | **4** |

> Every problem carries a stable ID (`lc-<number>` / `cf-<contest><index>`), a verified outbound link, and its curriculum *"Why Solve This"* note — unit-tested on every run.

---

## Feature Spotlights

### 1. Offline-First Guest Mode + Seamless Cloud Sync
- **Zero-setup start:** Runs 100% in the browser with **no environment variables required**. Status/progress live in `localStorage` (`dsa27:v1:*`) and large Markdown notes + solution code live safely in `IndexedDB`.
- **Optimistic writes & cross-tab sync:** Every toggle updates in `<50ms`, persists with debounced writes, syncs across open tabs via `BroadcastChannel`, and falls back gracefully if storage quota is hit or disabled.
- **Optional Supabase Cloud Mode:** Email/password (with instant confirmed server-side signup when `SUPABASE_SERVICE_ROLE_KEY` is configured — no email-verify double-login loop) and Google OAuth, followed by a clean **username onboarding** flow (`/onboarding`) and a **Guest → Account Merge Modal** (Merge / Replace / Keep Separate + pre-merge JSON backup).
- **Backwards-compatible schema sync:** Automatically reads/writes extended profile stats, spaced-repetition `review_events`, daily task state, paused days, achievements, and external contest URLs — with graceful fallback to the base `0001` schema so nothing breaks mid-migration.

### 2. Interactive 27-Step Roadmap (`/roadmap`)
- **Accordion tracker** organized by **5 Phases** and **28 Steps** with core-concept tags, mini progress bars, mandatory completion checkmarks, and deep-linking (`/roadmap#step-9`).
- **Four-state problem tracking:** `Not started` → `Attempted` → `Solved with hint` → `Solved independently`, with separate totals for **All** vs **Mandatory `[M]`**.
- **URL-synced filters & fast navigation:** Filter by platform (`Both | LC | CF`), status, difficulty, Level (`A / B / C`), mandatory-only, bookmarked, has-note, due-for-revision, or CF rating range.
- **Problem detail drawer:** Built-in solve timer (with soft 30m/35m roadmap alerts), hint toggle, attempt count, key pattern & `O(T/S)` fields, **four-stage DP checklist** on Steps 26–27 (*Recursion → Memoization → Tabulation → Space Opt*), Markdown notes, saved solution code (Java / C++ / Python), GitHub link, and review history.
- **Power tools:** Bulk *"Mark mandatory done"* / clear step with undo toast, plus keyboard shortcuts (`/` search, `j/k` move, `x` toggle, `n` note, `r` star, `?` help).

### 3. Spaced Repetition Engine (`/revision`)
- Implements the exact **`D0 → D3 → D7 → D14 → D30`** review schedule computed from your first-attempt date.
- **Auto-enrollment:** Flags problems solved with hints, taking `>30 min`, or starred `★`.
- **Actionable queues:** `Due today`, `Overdue`, `Upcoming`, and `Mastered` tabs with stage-specific recall goals and `Nailed it` / `Struggled` (resets to D3) / `Reset` actions.
- **Printable 7-column revision log** with print-optimized CSS and one-click **CSV export**.

### 4. Today Command Center (`/today`)
- Opens straight onto two expanded hero blocks:
  - **Your Progress:** `84px` progress ring, current week vs total, mandatory solved/remaining, ahead/on-track/behind pill, and a **5-phase segmented progress rail (`P1`–`P5`)** linking directly to `/roadmap`.
  - **Time Studied:** Today's logged hours, daily target progress bar (`1.5h` Beginner / `2.5h` Accelerated), **7-day study rhythm spark-bars** with hover tooltips, one-click `+15m` / `+30m` / `+60m` logging, and a discreet `-15m` undo control.
- **Dual study timelines:** Switch anytime between **Beginner (20–25 wk)** and **Accelerated (12–16 wk)** with **Maintenance Mode** (30m/day exam-week pause that shifts deadlines without breaking streaks) and **`.ics` calendar export**.
- **Auto-suggested problems & daily checklist:** Pulls the next unsolved mandatory LC/CF problems matching today's plan focus.

### 5. Contests, Upcoming Rounds & CF Rating Ladder (`/contests`)
- **Live Upcoming Contests:** Cached server route (`GET /api/connectors/upcoming-contests`, 15m TTL, partial-success resilient) pulling upcoming **Codeforces** rounds and **LeetCode** Weekly/Biweekly contests — compact 2-column layout with `ALL / CF / LC` filters, local start times, durations, and live countdowns.
- **6-Stage Codeforces Rating Ladder:** Tracks solved roadmap CF problems from `800–1000` through `2000+` with focus guidance per stage.
- **Contest history & upsolve queue:** Live & virtual contest logging, rating history chart, checkable upsolve items, and direct external links to every contest page (preserved across devices via `external_url` / `external_id`).
- **Interactive constraint calculator:** Enter `N` to instantly get the target time complexity & recommended patterns.

### 6. Live Platform Connectors (`/profile` & `/contests`)
- **Codeforces Connector:** Server-cached (`5m` TTL, request throttling) public API integration pulling rating, max rating, rank, recent contest history, and matching accepted submissions back to roadmap problems.
- **LeetCode Connector:** Server-cached public GraphQL connector syncing total/E/M/H counts, contest rating, contest history, and recent accepted solves — plus a **bulk import parser** for pasting older LC numbers, slugs, or URLs.
- No passwords, cookies, or private tokens ever requested or stored.

### 7. Dashboard, Lab, Assessments, Checklist & Reference
- **Dashboard (`/dashboard`):** Progress ring, phase bar chart, LC vs CF split, Level A/B/C breakdown, difficulty distribution vs target (`20% Easy / 65% Medium / 15% Hard`), streak tracking, **365-day activity heatmap**, milestone bars, and declarative achievements.
- **Java From-Scratch Lab (`/lab`):** Track all **13 core data structures** across `Implemented`, `Dry-run done`, and `Re-implemented from memory` with complexity references, common mistake callouts, GitHub links, and notes.
- **Assessments & Mock Interviews (`/assessments`):** Timed countdowns for all **5 phase mastery gates** (soft-gated, never hard-locked) plus a **45-minute mock interview protocol timer** with phase prompts and reflection logs.
- **Final Readiness Checklist (`/checklist`):** 6 readiness milestones auto-derived from real progress (completed steps, lab structures, contests, mocks) with manual override support.
- **Reference Library (`/reference`):** Step 0 Java prerequisites, Fast I/O template, DSU reference implementation (one-click copy), Big-O collections table, and 8 Basic Math topics.
- **Profile, Avatars & Data Portability (`/profile`):** 9 custom profile avatars, duplicate-username conflict detection, guided **Product Tour** replay, JSON export/import (Zod-validated with Merge/Replace preview), full CSV export, and danger-zone reset.

---

## Crafted Themes

Four architectural, dual-mode (Light & Dark) themes designed for long coding sessions — built on CSS custom properties (`data-accent`), tinted neutral canvases, crisp hairline grids, and AA+ accessible contrast. Preview live inside **Edit Profile** (reverts on Cancel) or apply instantly in **Profile → Settings & Data**.

| Theme | Accent (Dark / Light) | Canvas (Dark / Light) | Character |
| --- | --- | --- | --- |
| **Amber** *(default)* | `#ffa116` / `#a86400` | `#0e0e10` / `#f4f3ef` | Industrial yellow & carbon black |
| **Pine Sage** | `#52b788` / `#2b6f50` | `#0c110f` / `#f1f4f1` | Botanical green & obsidian graphite |
| **Blueprint** | `#6b9df2` / `#2553a8` | `#0b0f16` / `#f1f4f8` | Drafting fountain-pen cobalt & slate |
| **Terracotta** | `#d97757` / `#b34f30` | `#120e0c` / `#f6f1eb` | Warm kiln clay & espresso charcoal |

Includes custom pure-CSS, theme-aware up/down steppers replacing native OS number spinners across forms.

---

## Architecture

```mermaid
flowchart LR
  UI["Next.js 15 App Router UI<br/>(React 19 · Tailwind v4)"] --> Store["Zustand Store<br/>+ BroadcastChannel"]
  Store --> Sync["SyncingAdapter<br/>(Local-first · Batch Queue)"]
  Sync --> Local["LocalStorageAdapter"]
  Local --> LS[("localStorage<br/>dsa27:v1:*")]
  Local --> IDB[("IndexedDB<br/>Notes & Solution Code")]
  Sync -. Optional Cloud .-> Supa["SupabaseAdapter<br/>(Legacy-Schema Fallback)"]
  Supa -. RLS Postgres .-> DB[("Supabase Postgres<br/>10 Tables + Triggers")]
  UI --> API["Next.js Route Handlers"]
  API --> CF["Codeforces Public API"]
  API --> LC["LeetCode Public GraphQL"]
  API --> AuthAdmin["Supabase Admin Signup<br/>(Server-only Key)"]
```

### Tech Stack
- **Framework:** Next.js 15 (App Router, Turbopack), React 19, TypeScript (strict)
- **Styling & Motion:** Tailwind CSS v4, Radix UI primitives, `lucide-react`, custom brutalist liquid-glass plates & GPU-composited transitions
- **State & Storage:** Zustand, TanStack Query, `idb-keyval` (IndexedDB), `BroadcastChannel`
- **Data Viz & Content:** Recharts, `react-markdown`, `remark-gfm`, Zod validation
- **Backend (Optional):** Supabase Auth + Postgres with Row Level Security (RLS)
- **Testing & Quality:** Vitest, React Testing Library, Playwright, ESLint, Prettier

---

## Quick Start

Run locally in **Guest / Local mode** with zero configuration:

```bash
git clone https://github.com/KeenuX/DSA-27.git
cd DSA-27
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click **or continue locally without an account →**.

---

## Optional Supabase Cloud Setup

1. **Configure environment variables** — copy `.env.example` to `.env.local`:

   | Variable | Required | Scope | Purpose |
   | --- | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Cloud only | Public | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Cloud only | Public | Supabase anon/publishable key |
   | `NEXT_PUBLIC_SITE_URL` | Optional | Public | Canonical site URL for OAuth redirects & SEO |
   | `SUPABASE_SERVICE_ROLE_KEY` | Optional | **Server only** | Enables instant confirmed email signup via `/api/auth/signup` (no email-verify double-login loop). Never prefix with `NEXT_PUBLIC_`. |

2. **Run database migrations** in the **Supabase Dashboard → SQL Editor** in order:
   1. [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) — creates all 10 tables, `updated_at` triggers, auto-profile trigger, and strict RLS policies.
   2. [`supabase/migrations/0002_sync_gaps.sql`](supabase/migrations/0002_sync_gaps.sql) — safely adds extended LC/CF stat columns, `maintenance_paused_days`, `daily_tasks_done`, `unlocked_achievements`, `activity_days.maintenance_done`, `contests.external_id` / `external_url`, and the `review_events` index (`add column if not exists`).
   3. [`supabase/migrations/0003_security_and_rls_perf.sql`](supabase/migrations/0003_security_and_rls_perf.sql) — hardens trigger function permissions/`search_path` and optimizes RLS policies with `(select auth.uid())`.

3. **Configure Supabase Auth providers:**
   - Enable **Email/Password** (and optionally **Google** OAuth).
   - Add `http://localhost:3000/auth/callback` (and your production `/auth/callback`) to **Redirect URLs**.
   - If you don't set `SUPABASE_SERVICE_ROLE_KEY` in production, you can disable **Confirm email** under **Authentication → Providers → Email** for direct signup → onboarding flow.

---

## Routes & API Map

### App Routes
| Route | Purpose |
| --- | --- |
| `/` | Editorial landing page with auth-aware CTAs |
| `/dashboard` | Progress rings, charts, streak, 365-day heatmap, milestones, achievements |
| `/roadmap` | Main 28-step accordion tracker, filters, search & problem detail drawer |
| `/today` | Expanded Progress & Time Studied hero blocks, daily checklist, `.ics` export |
| `/revision` | Spaced-repetition queues (`D0→D3→D7→D14→D30`), printable log & CSV export |
| `/contests` | Upcoming contests, platform connectors, CF rating ladder, contest log & calculator |
| `/lab` | 13 Java from-scratch data structure implementations |
| `/assessments` | 5 phase mastery gates + 45-min mock interview timer & log |
| `/checklist` | Auto-derived final interview & CP readiness checklist |
| `/reference` | Step 0 Java toolkit, Fast I/O, DSU code, complexity & math tables |
| `/profile` | Avatar, 4 color themes, appearance, connectors, import/export, danger zone |
| `/onboarding` | First-run username, coding handles, study pace & focus setup |
| `/login` · `/signup` · `/forgot-password` · `/auth/callback` | Auth & OAuth callback flows |
| `/privacy` | Clear breakdown of what is stored locally vs in the cloud |

### Server API Routes
| Endpoint | Purpose | Caching |
| --- | --- | --- |
| `POST /api/auth/signup` | Instant confirmed email signup via server-side Supabase Admin API | `no-store` |
| `GET /api/connectors/codeforces` | Proxies & caches CF `user.info`, `user.rating`, and `user.status` | 5m TTL, throttled |
| `GET /api/connectors/leetcode` | Proxies & caches LC public GraphQL stats, contests & recent ACs | 5m TTL |
| `GET /api/connectors/upcoming-contests` | Merges live upcoming CF & LC contests (partial-success tolerant) | 15m TTL |

---

## Scripts

```bash
npm run dev          # Start development server (Turbopack)
npm run build        # Production build
npm run start        # Run production build locally
npm run typecheck    # Strict TypeScript check (tsc --noEmit)
npm run lint         # ESLint check
npm test             # Run Vitest unit & dataset integrity tests
npm run verify:data  # Verify exact curriculum counts & outbound URLs
npm run test:e2e     # Run Playwright E2E critical flow tests
```

---

## Security & Privacy

- **Row Level Security (RLS)** enabled across every Supabase table (`auth.uid() = user_id` / `auth.uid() = id`).
- **Server-only privileged keys:** `SUPABASE_SERVICE_ROLE_KEY` is read exclusively inside `POST /api/auth/signup` and never bundled to the browser.
- **No scraping or credentials:** Never asks for LeetCode/Codeforces passwords or session cookies.
- **Safe exports & imports:** All imported JSON backups are validated strictly with Zod before merge/replace.
- **Open-redirect protection:** Post-auth redirects are sanitized via `getSafeReturnPath()`.

---

## Data Versioning & Adding Problems

- **Stable IDs:** Never rename existing IDs (`lc-<number>` or `cf-<contest><index>`), as user progress references them directly.
- **Adding a problem:**
  1. Add a `lc(...)` or `cf(...)` entry in [`src/data/problems.ts`](src/data/problems.ts) (with optional `slug` override for LeetCode exceptions like `powx-n` or `sqrtx`).
  2. Bump `DATA_VERSION` in [`src/data/roadmap.ts`](src/data/roadmap.ts).
  3. Update expected counts in [`src/data/__tests__/dataset.test.ts`](src/data/__tests__/dataset.test.ts) and run `npm run verify:data`.
- **State schema migrations:** Stored state carries `schemaVersion` (`SCHEMA_VERSION = 1` in [`src/lib/storage/stateHelpers.ts`](src/lib/storage/stateHelpers.ts)). Add forward transforms inside `migrateState()`.

<details>
<summary><strong>Project Structure</strong></summary>

```text
├── public/                 # Brand SVG icon, manifest, 9 generated avatars
├── src/
│   ├── app/                # Next.js App Router pages & /api routes
│   ├── components/
│   │   ├── connectors/     # Unified LC + CF public connectors card
│   │   ├── contests/       # Upcoming contests card & rating history chart
│   │   ├── dashboard/      # Activity heatmap & phase progress chart
│   │   ├── layout/         # AppShell, Navbar, Providers, GuestMergeModal, Toasts
│   │   ├── profile/        # Dual-mode architectural ThemePicker
│   │   ├── roadmap/        # RoadmapTracker, ProblemRow, ProblemDetailDrawer
│   │   ├── tour/           # Guided ProductTour
│   │   └── ui/             # Button, Card, Input (CSS steppers), Modal, Select, Progress
│   ├── data/               # Static typed curriculum, themes, avatars, reference, i18n
│   ├── lib/
│   │   ├── auth/           # Onboarding & safe redirect helpers
│   │   ├── cf/             # Codeforces client wrapper
│   │   ├── connectors/     # LeetCode connector & bulk input parser
│   │   ├── plan/           # Timeline, .ics export & on-track calculation
│   │   ├── srs/            # D0→D3→D7→D14→D30 spaced-repetition scheduler
│   │   ├── stats/          # Progress math, streak & derived achievements
│   │   ├── storage/        # StorageAdapter, Local, Supabase, Syncing, IndexedDB, Migrations
│   │   └── links.ts        # LeetCode, Codeforces & contest URL builders
│   ├── store/              # Zustand tracker store + BroadcastChannel sync
│   └── types/              # Shared TypeScript contracts
├── supabase/migrations/    # 0001_init.sql, 0002_sync_gaps.sql & 0003_security_and_rls_perf.sql
└── tests/e2e/              # Playwright E2E critical flows
```

</details>
