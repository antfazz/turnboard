# TurnBoard — Family Chore Rotation & Parent Sign-Off

A clean, colorful, offline-capable family chore rotation app for phones and tablets. Tracks strict turn queues for irregular chores (such as emptying the dishwasher) and requires a parent's private password to digitally sign off on completed chores.

## Key Features
- **Turn Rotation Queue**: Automatically rotates turns (e.g. James → Zoe → Daniel → James) only after a parent signs off.
- **Private Passwords**: Every child and parent has a private password managed in Parent Admin. Children can mark a chore done, and only a parent password can digitally sign off and record the exact day and time.
- **Family Photo Upload**: Upload photos for every child and parent (auto-cropped and saved locally).
- **History & Parent Metrics**: Filterable log with CSV export, turn fairness breakdown, and task/member admin controls.
- **Offline PWA & Local Backup**: Works offline via Service Worker + `localStorage`, with `.json` backup/restore.

## Running Locally & Uploading to GitHub
```bash
npm install
npm run dev
```
Build for static hosting (GitHub Pages, Netlify, Vercel, etc.):
```bash
npm run build
```
