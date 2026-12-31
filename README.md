# Vaani CS Copilot (demo)

A working demo of how a Customer Success Associate at a voice AI company could run weekly check-ins on live accounts.

**Live site:** https://vaani-cs-copilot.vercel.app

**Honesty note.** Every account, number and quote is made-up sample data. This is a personal project. It is not an official Vaani product and does not connect to Vaani's systems.

**What works today**

- A dashboard that shows who needs attention today, and why
- A page per account with trends, flags and growth ideas, each showing the rule behind it
- A check-in message composer (it drafts and copies, it never sends) and a check-in log
- Issue notes for engineering in a fixed format, with status tracking
- A feedback board grouped by theme, with a markdown note for the product team

**Planned, not built yet:** a growth pipeline, a weekly brief with voice, editable rules on screen, and optional AI help with drafts.

## Run it

Needs Node 20.9 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. The database is created and filled on the first visit.

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests |
| `npm run test:e2e` | Runs the main flow in a real browser. Run `npm run build` first. Uses the Chrome on your computer; set `PLAYWRIGHT_CHANNEL=msedge` for Edge |
| `npm run typecheck` | TypeScript check |
| `npm run build`, then `npm start` | Production build |
| `npm run db:reset` | Puts the sample data back |
| `npm run db:generate` | Makes a migration after changing `src/db/schema.ts` |

## Reset the data

Use the "Reset demo data" button at the top of any page, or `npm run db:reset`. The demo has one shared workspace, so a reset affects everyone looking at it.

## Change a rule

All the rules are plain functions in `src/lib/scoring.ts`.

- **Change a threshold:** edit `DEFAULT_THRESHOLDS` at the top of the file.
- **Add a rule:** add one function to `healthRules` or `growthRules`, and one test to `tests/scoring.test.ts`. It is picked up automatically.

Every account starts at 100 and loses points for each rule that applies. 80 or more is Healthy, 60 to 79 is Watch, and below 60 is At risk.

## Deploy on Replit

1. Push this folder to a GitHub repository and import it into Replit. The `.replit` file sets the run, build and port settings.
2. Press Run to check it in the workspace.
3. Open Publishing, choose Autoscale, set the maximum number of machines to 1, and publish. Publishing can cost money, so check the price Replit shows first.

One machine matters because each machine keeps its own copy of the SQLite file. Replit also advises against relying on files written by a published app: visitor changes may disappear on a restart or republish, and the sample data is then created again. To keep changes, set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` to a hosted libSQL database.

## Deploy on Vercel

Import the repository; no settings are needed. Vercel only allows temporary files, so changes there do not last unless `DATABASE_URL` points to a hosted libSQL database.
