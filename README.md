# My Smart Study Planner — Bihar Board Class 10

An intelligent daily study & revision planner for the board examination
beginning **17 February 2027**. You configure only your **wake-up time** and
**bedtime**; the planner decides what to study every day (at least five
subjects, Mathematics + Physics compulsory), tracks every chapter, and
schedules spaced revisions automatically (1 / 3 / 7 / 14 days).

Purple/lavender premium UI, phone + computer, dark/light modes.

## Run it

```
node server.mjs
```

Open the printed address (default http://localhost:8003). Node 18+, no
dependencies to install. Files: `server.mjs` (website + accounts + cloud
storage), `index.html` (whole UI), `data/store.json` (accounts' saved
planners — back this up!), `.env.example`.

## Accounts: Google sign-in + cloud data

Sign in from the header and your planner saves **per account on the
server**, following you between devices (plus a local copy; offline edits
sync on reconnect). Right now the server runs in clearly-labelled
**preview demo mode** (name + email, no password). To enable real
**Sign in with Google** (free, ~5 minutes, one time):

1. console.cloud.google.com → create/select a project.
2. **APIs & Services → OAuth consent screen** → External, app name + your
   email → Save.
3. **Credentials → Create credentials → OAuth client ID (Web application)**.
4. **Authorized JavaScript origins** = your exact site address
   (e.g. `http://localhost:8003` and/or your deployed domain).
5. Put the Client ID in `.env` beside `server.mjs`:
   `GOOGLE_CLIENT_ID=123…apps.googleusercontent.com`
6. Restart the server. Google's own button appears; the server verifies
   every Google token. Demo sign-in switches off automatically.

Deploy `server.mjs` + `index.html` to Render/Railway (or any Node host):
start command `node server.mjs`, env `GOOGLE_CLIENT_ID=…`. **Warning:**
free hosts may wipe the filesystem on restart — attach persistent storage
for `data/` or export JSON backups from Settings regularly.

## How it works

- **Setup (2 settings only):** wake-up + bedtime, asked once on first open,
  editable any time (header of Today screen, Study Plan, Settings).
  No breakfast/lunch/dinner/exercise/break questions — and **no meal or
  break entries ever appear in the timetable**. The study window is simply
  wake-up → bedtime; change either time and today rebuilds instantly.
- **Daily five-subject system:** Mathematics + Physics every day, plus a
  fair rotation of the other subjects (by remaining chapters, due
  revisions, days since last studied, priority). Each block shows subject,
  chapter number + name, New vs Revision, start–end clock times, duration
  and a Done checkbox. Blocks fill the window back-to-back. If the window
  is too small, the planner says so openly instead of silently dropping a
  subject. Completed chapters never return as "new" — only as revisions.
- **Tick ≠ chapter finished:** ticking a new-chapter block asks
  *Chapter finished?* with actual minutes + progress %. Only "Yes" marks
  the chapter complete (completion date recorded) and starts revisions.
  Unfinished chapters are always picked first next time — never skipped.
- **Automatic revisions:** on completion → +1, +3, +7, +14 days. Due
  revisions are inserted into the daily plan, lead when overdue, and stay
  pending until ticked (they never disappear). Tick a revision block (or
  "Mark revision done" in Revision Centre) to record it.
- **Dates:** syllabus target **12 Feb 2027** (five days before the exam); **13–16 Feb revision-only**;
  examinations from **17 Feb 2027** (reported timetable in Settings,
  editable). Countdown, totals and completion % are always live.
- **Weekly revision panel** uses your *actual* study/completion dates:
  studied/completed this week, due this week, overdue list.
- **Tracker** per chapter: Not Started / In Progress / Completed /
  Revision Pending / Revision Completed, partial %, priority, estimated
  vs actual minutes, first-studied + completion dates, revision stage and
  next due date, important/practice questions, formula sheets,
  definitions, weak topics, notes. Reopen any chapter any time.

### Marks weightage drives the plan (added Dec 2026)
Before generating study time, the planner judges each chapter's expected
marks from the BSEB model-paper pattern (used only for *prioritisation*,
never presented as a guaranteed question list):
- **Mathematics 100** — Algebra, Trigonometry, Geometry ~20 each;
  Number System, Coordinate Geometry, Mensuration, Statistics+Probability
  ~10 each; splits inside a unit are estimates.
- **Science 80 theory + 20 internal** — Physics 27 (Electricity
  heaviest), Chemistry 26, Biology 27 (Life Processes heaviest).
- **Social Science 80 + 20** — History 20, Geography 20, Political
  Science 17, Economics 17, plus a separate **Disaster Management**
  6-mark track (6 chapters seeded on first load of this version).
- **Hindi 100** — the Godhuli textbook carries 40 marks and Varnika 10,
  spread over your 29 chapters; grammar 15, writing 15 and the unseen
  passage 20 sit outside chapter marks (practise them via revisions).
- **Sanskrit 100** — spread over the 14 Piyusham chapters.

How it drives the planner: within a subject the highest-weightage
unfinished chapter is scheduled first; each day's time is shared between
subjects in proportion to their remaining weighted marks (minimum
30 minutes per subject, so a small subject is never dropped); due
revisions of high-weightage chapters get longer blocks. Progress bars
show "~X marks covered / left (est.)" next to chapter counts, and
Analytics has a "Syllabus weightage — expected marks" panel. Details and
sources are summarised in Settings → "Marks weightage".

## Chapter database (honest by design)

Seeded from your project §4: Mathematics 15 (done 2,3,4,8,9,11,12),
Physics 6 (1–3), Chemistry 6 (1–2), Biology 8 (1–4), History 8 (1–2),
Political Science 5 (1), Economics 7 (none), Disaster Management 6 (none),
Geography 12 (first division
प्राकृतिक संसाधन partially done → Chapter 1 In Progress), Sanskrit 14
(1–3), Hindi 29 **exact titles** in three separate books (गद्य 12, काव्य 12,
वर्णिका 5; none completed). English is not in the syllabus.

Titles for subjects whose lists weren't spelled out in the project text
were filled from the researched BSEB/NCERT chapter lists and are flagged
**"Title to confirm"** — they match the standard Bihar Board book order,
but please verify against your own book / school list (open a chapter's
*Details & notes* to correct any title, or paste a full list in
**Import Checklist**). Geography subdivisions beyond प्राकृतिक संसाधन
work the same way: add/edit chapters in the tracker. Confirm the database
from the banner in Chapters once titles look right — everything stays
editable. Your Hindi titles remain exactly as supplied, and your chapter
numbering/counts were never changed by the research.

Previously completed chapters have no completion date stored (your project
didn't give dates), so their spaced revisions start once you add the date
in the tracker (Completion date field). New completions from today are
dated automatically.

## Limitations (stated honestly)

- **Alarms/notifications when the app is closed do not work** (browsers
  require a push-service setup for background alarms). The countdown timer
  and end-sound work while the page is open.
- Real Google sign-in needs your free Client ID (above); until then the
  demo sign-in demonstrates the identical per-account cloud saving.
- Data lives in `data/store.json` on the server — back it up, or attach
  persistent storage when hosting publicly.
- Weightage figures are **estimates** from BSEB pattern analyses (unit
  totals are consistent across sources; per-chapter splits inside a unit
  are apportioned estimates). They prioritise your study order/time —
  they cannot guarantee which questions the paper asks. No PYQs are
  claimed; practice is labelled practice.
- Researched chapter titles are flagged "to confirm" until you check
  them against your book.

## Verified

Beautify pass (Dec 2026): student-friendly glassmorphism + gradient theme, animated aurora background with floating study emojis, shimmer progress bars, gradient nav/buttons/countdown, and a daily motivational quote banner on the dashboard (quote rotates by date; reduced-motion respected). Verified in real Chrome (6/6 checks, screenshots desktop + mobile, no console errors); the jsdom weightage suite still passes 26/26. Real-time pass: the dashboard hero is driven by the actual clock — it shows the LIVE block for the current time (with ticking countdown + progress bar), otherwise the UP NEXT pending block, or a window-over missed/carry-forward state after bedtime; the timeline marks Live/Missed/Up-next, passed unticked blocks stay pending and carry forward (never deleted), and the hero auto-switches at block boundaries and at midnight without a reload (verified with a fake-clock Chrome run, 10/10, no console errors).

67 functional tests (seed counts/completed sets, exact Hindi titles,
5-subject rule with compulsory Math/Physics, window limits + conflict
messages, no meal/break blocks, revision +1/+3/+7/+14 lifecycle, tick ≠
complete, partial progress, weekly panel from real dates, wake-time
recalculation, reload persistence) and a full browser run (2-setting
setup → sign-in → 6-block day → tick modal → cloud restore after local
wipe), no console errors. Date tests (10/10) confirm the 17 Feb 2027
exam start, syllabus-by-12-Feb (5-day gap), revision-only 13–16 Feb and
auto-migration of older saved dates. Weightage tests (26/26) confirm
per-subject mark totals (Maths 100, Science 27+26+27, SST 20+17+17+6,
Geography ~20), weight-ordered chapter picking, weight-proportional
daily time sharing (every subject ≥30 min, window filled exactly) and
auto-migration of previously saved chapters.
