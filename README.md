# PMP Quest 2

Gamified PMP exam study app (2026 ECO). Version 2 lives in its own repository; PMP Quest v1 is unchanged.

## What's new in v2
- **Phase track:** Kickoff (3 circles), Planning (5), Executing (6), Monitoring & Controlling (7), Exam rehearsal (8) → **Maturity achieved**. The path shows one button per circle (1.1, 1.2, 1.3…). Each circle = 6 mixed lessons of 5 questions (People 10 · Process 12 · Business 8). Kickoff has no cutoff; the other phases use hidden cutoffs (70 / 75 / 85 / 90% on first attempts), editable in `app.js` (`PHASES`). Lessons always show the answer and explanation.
- **One track:** all five phases on a single path, from Kickoff to Maturity achieved, with a checkpoint after every circle.
- **Agile inside the domains:** the 195 agile questions are mapped to ECO tasks. Scenario ones (65) join the path and the mock; concept ones (130) appear in lessons only. 12 new scenario questions keep the pool at 33/41/26. The Agile tab still offers agile-only practice by topic.
- **Reviewing:** every question you got wrong, with the right answer and a button to practice them.
- **Progress:** a ▶ button on every ECO task and agile topic starts a 5-question lesson.
- **Full mock exam only:** 180 questions, 240 minutes, three sections of 60 with two optional 10-minute breaks (clock paused), flags, section review grid, resume after closing the browser.
- Progress is saved in the browser under its own key, so it never mixes with v1.

## Deploy on GitHub Pages
1. Create a new public repository named `pmp-quest-v2`.
2. Upload all files from this folder to the repository root (index.html must be at the root).
3. Settings → Pages → Source: "Deploy from a branch" → Branch `main`, folder `/ (root)` → Save.
4. After 1–2 minutes the app is at `https://<your-user>.github.io/pmp-quest-v2/`.

Independent study tool. Not affiliated with or endorsed by PMI. PMP and PMBOK are registered marks of the Project Management Institute, Inc.
