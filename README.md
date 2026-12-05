# TurnBoard — Family Chore Rotation & Parent Sign-Off

A clean, colorful, offline-capable family chore rotation app for phones and tablets. Tracks strict turn queues for irregular chores (such as emptying the dishwasher) and requires a parent's private password to digitally sign off on completed chores.

## Deploying to GitHub Pages
This project includes a ready-to-use GitHub Actions workflow (`.github/workflows/deploy.yml`).

1. Push your changes to the `main` branch.
2. In GitHub, open **Settings → Pages → Build and deployment → Source** and change it from **Deploy from a branch** to **GitHub Actions**.
3. Wait ~1 minute for the **Deploy TurnBoard to GitHub Pages** workflow in the **Actions** tab to finish, then visit your GitHub Pages URL.

## Running Locally
```bash
npm install
npm run dev
```
Build production bundle:
```bash
npm run build
```
