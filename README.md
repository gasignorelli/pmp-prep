# PMP Quest 2

Gamified PMP exam study app (2026 ECO). Version 2 lives in its own repository; PMP Quest v1 is unchanged.

## What's new in v2
- **Phase track:** Kickoff (3 circles), Planning (4), Executing (4), Monitoring & Controlling (5), Exam rehearsal (7) → **Maturity achieved**. The path shows one button per circle (1.1, 1.2, 1.3…). Each circle = 5 mixed lessons of 5 questions (People 8 · Process 10 · Business 7). 23 circles = 575 questions: one circle a day finishes the path in about 23 days. Kickoff has no cutoff; the other phases use hidden cutoffs (70 / 75 / 85 / 90% on first attempts), editable in `app.js` (`PHASES`). Lessons always show the answer and explanation.
- **One track:** all five phases on a single path, from Kickoff to Maturity achieved, with a checkpoint after every circle.
- **Agile inside the domains:** 200 original agile questions (100 scenarios in the path and mock, 100 concept checks in lessons only), mapped to ECO tasks. Exam pool: 746 questions, 33.0 / 41.0 / 26.0%.
- **Reviewing:** every question you got wrong, with the right answer and a button to practice them.
- **Progress:** a ▶ button on every ECO task and agile topic starts a 5-question lesson.
- **Full mock exam only:** 180 questions, 240 minutes, three sections of 60 with two optional 10-minute breaks (clock paused), flags, section review grid, resume after closing the browser.
- Progress is saved in the browser under its own key, so it never mixes with v1.

## Deploy on GitHub Pages
1. Create a new public repository named `pmp-quest-v2`.
2. Upload all files from this folder to the repository root (index.html must be at the root).
3. Settings → Pages → Source: "Deploy from a branch" → Branch `main`, folder `/ (root)` → Save.
4. After 1–2 minutes the app is at `https://<your-user>.github.io/pmp-quest-v2/`.

## Shared statistics (Supabase)
- **Difficulty:** every question shows Easy / Medium / Hard. It starts from a rule (concept checks easy; scenarios medium; charts, cases, calculations and "choose two" hard) and adjusts to the real first-attempt accuracy of all users (easy > 75%, hard < 45%).
- **Percentile bands:** the Progress tab shows "You are ahead of 25 / 50 / 75 / 90% of users", from the last 100 answers weighted by difficulty. It appears once the user has 50 answers and there are 20 active users.
- Answers are sent anonymously (random device ID, no name or e-mail).

### One-time setup
1. Supabase → SQL Editor → New query → paste `supabase-setup.sql` → Run.
2. `config.js` already holds the project's publishable key. The project URL is set in `app.js` (`SB_URL`).
3. Free Supabase projects pause after a week with little activity; with daily use this should not happen. A paused project keeps its data and can be resumed from the dashboard.

## Report, sync, mock analysis, admin dashboard
- **Report this question:** link under every explanation; reports go to Supabase.
- **Use on other devices:** Progress → "Create my sync code" (6 characters). Enter it on another device to continue there. No account.
- **How sync works:** each device adds only what changed since its last sync, so answers from two devices are combined instead of overwritten. Setup: run `supabase-setup-3.sql` once in Supabase → SQL Editor.
- **Mock analysis:** after a full mock, the 5 tasks with most errors (▶ to practice) and the average time per question per section vs. exam pace (80 s).
- **Admin dashboard:** `dashboard.html` (same site, e.g. `/pmp-prep/dashboard.html`), protected by the password stored in Supabase. Users, activity, accuracy, question levels, reported questions (with "Resolved"), questions to check, mock results, searchable list of all questions.
- **Maintenance:** `.github/workflows/maintenance.yml` pings Supabase daily (no pausing) and makes a weekly backup kept 90 days (needs the repository secret `ADMIN_SECRET`).

### Setup for this part
1. Supabase → SQL Editor → run `supabase-setup-2.sql`.
2. In the SQL Editor, set your dashboard password (choose your own):
   `insert into public.admin_secret values (encode(sha256(convert_to('YOUR-PASSWORD', 'UTF8')), 'hex'));`
3. GitHub → Settings → Secrets and variables → Actions → New repository secret: name `ADMIN_SECRET`, value = the same password.

Independent study tool. Not affiliated with or endorsed by PMI. PMP and PMBOK are registered marks of the Project Management Institute, Inc.
