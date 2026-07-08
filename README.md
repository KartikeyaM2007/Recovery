# Recovery

A polished local-first productivity dashboard for UPSC preparation, AI/ML learning, DSA, project building, job applications, gym, supplements, and night routine tracking. The UI uses a warm cream, black, and dark-teal command-center theme with compact spreadsheet-style habit grids.
live : https://recovery-iota-rust.vercel.app/
## Setup

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Features

- Weighted daily completion instead of raw checkbox-only scoring.
- Clickable daily tracker for UPSC, AI/ML, DSA, projects, jobs, gym, supplements, and night shutdown.
- Hybrid minute tracking for study and reading blocks.
- GitHub-style yearly contribution heatmap with red, yellow, and green completion levels.
- Calendar command deck where clicking a date opens a connected day detail view.
- Weekly planner with Monday-Sunday cards and quick week navigation.
- Monthly habit grid with analytics, top habit ranking, per-day toggles, and add/delete controls for connected habits.
- Seven appearance layouts: Recovery Cream, Straight Black, Blue White, Paper Ink, Monochrome, Sage Calm, and Midnight Focus.
- Calm professional background motion plus a subtle animated Recovery wordmark.
- Delete controls work on default and custom rows. Default tasks are hidden globally; custom connected habits are removed globally.
- Row deletion lives behind Manage rows so core habits are harder to remove by accident, and hidden defaults can be restored.
- Recharts analytics for daily progress, weekly progress, category breakdown, supplements, gym, and UPSC vs AI/ML hours.
- Notes, mood, sleep hours, connected custom habits/tasks, target minutes, timing labels, category filtering, JSON import/export, and reset confirmation.
- Browser localStorage persistence. No backend or authentication required.

## Daily Routine Defaults

- UPSC: static subject, NCERT / standard book, current affairs, answer writing / revision.
- AI/ML: theory and coding / notebook / model work.
- DSA: two problems plus revision / notes.
- Projects: meaningful commit plus feature / bugfix / documentation.
- Jobs: applications, referrals, resume / cover letter, job tracker.
- Gym: workout, warm-up / mobility, recovery.
- Supplements: fish oil, calcium, three creatine tablets, magnesium before sleep.
- Night routine: 30 minutes story reading, plan tomorrow, no doomscrolling.

## Data

Everything is stored in your browser under `life-command-center:v1`. Use Settings > Export JSON before clearing browser data or moving devices.
