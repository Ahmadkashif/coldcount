# Coldcount

Coldcount reads the probe file from a refrigerated container and counts its cold treatment against the U.S. schedule. It shows when each line of the schedule ends, what broke it, and if that is before the ship docks. It isn't a treatment certificate. Only an authorized officer can declare a treatment complete.

![One container](docs/screenshots/container.png)

## Run it
Needs Node 24 or newer.

```sh
npm ci
npm run dev          # http://127.0.0.1:5235
```

The database is made on first start. "Try it with sample data" on the home page opens seven made-up containers without an account. `npm run seed` makes a sample account you can sign in to.

For production: copy `.env.example` to `.env`, fill in what you need, then run `npm run build && npm start`, or `docker compose up --build`. `GET /api/health` answers 200 when the app and database work.

| Without this | What happens |
|---|---|
| `SMTP_URL` | Messages stay in an outbox: `npm run outbox` |
| Stripe keys | Everyone is on the free trial, and no payment page is shown |
| `CONTACT_EMAIL` | Contact page messages go to the outbox |

## Tests
```sh
npm run typecheck
npm test                       # engine, API, isolation between workspaces
npx playwright install chromium
npm run test:e2e               # laptop and phone, with accessibility checks. PW_CHANNEL=chrome uses installed Chrome
npm run eval                   # the comparison below
```

## Does the count work?
We wrote 40 made-up voyages and worked out each answer by hand from the rules before running the program (`eval/cases.ts`). The question: at what hour is the treatment full?

| Way of counting | Finish right to the hour | Shows hours an officer may question |
|---|---|---|
| Coldcount | 40 of 40 | yes, in the 10 voyages that have them |
| Add up all cold hours | 27 of 40 | no |
| Count again from the last red number | 27 of 40 | no |

Read this with care. The person who wrote the voyages also wrote the program, and many are awkward on purpose. It shows that the rules are applied as written. We found no real probe files with an open licence, and no carrier's real file has been tried.

## Changing a rule
Schedules and limits are in `rules/rules.json`, with source links and the day they were checked. The site shows them on "The rules we count by". Change the record, set `checked` to today, run `npm test`, then build and restart. `kind` is `copy` when we could only read someone else's copy of the government's page.

## Where things are
| Folder | What |
|---|---|
| `src/engine` | Reading files, counting, the report. Plain TypeScript, no framework |
| `src/product`, `src/client`, `src/app` | Screens and API |
| `src/server` | Accounts, workspaces, plans, mail, files |
| `rules` | Dated schedules and limits |
| `migrations` | Database changes, run on start |
| `eval` | The 40 voyages |
| `brand` | Logo and colours |

## Backup and restore
`npm run backup` copies the database, files and secret to `backups/<time>`. It is safe while the app runs. To restore, stop the app, put those files in `DATA_DIR`, and start it again. Test a restore before you have customers.

See `STATUS.md` for what is proven and what isn't, `docs/PRODUCT.md`, `docs/MARKET.md` and `DATA_LICENSES.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
