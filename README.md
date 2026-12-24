# DOKO Tours & Travels

The public website, its admin, and the server behind both. React and Vite in the browser, Express and SQLite on the server.

## Start

Needs Node 24 or newer.

```
npm ci
cp .env.example .env        # then fill it in; MAIL_DRY_RUN=true prints emails instead of sending
npm run dev                 # site on http://localhost:5173, admin on /admin
```

`npm run admin:password -- "a long, unique password"` makes the value for `ADMIN_PASSWORD_HASH`.

## Check

| Command | What it does |
| --- | --- |
| `npm run lint` | Finds mistakes in the code |
| `npm test` | Shared rules and the server, about 20 seconds |
| `npm run build` then `npm run test:e2e` | The built site in a real browser, about 2 minutes |
| `npm run check` | All of the above |

Tests start their own server with an empty, temporary database. They cannot reach `server/data`. On your computer the browser tests use Microsoft Edge; set `BROWSER_CHANNEL=chrome` to use Chrome. `playwright.config.js` explains how to test in Firefox, Safari's engine and Brave. GitHub runs the same checks on every pull request.

## Go live

On Render, `render.yaml` holds the settings: create a Blueprint from this repository and type in the private values when asked (`SMTP_PASS`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`). After that, every merge into `main` goes live once the checks pass.

On any other host:

1. Set `SITE_URL`, `TRUST_PROXY`, the mail settings and the admin account in `.env`.
2. Copy `server/data` somewhere safe.
3. `npm ci`, `npm run build`, `npm start`. After every new build, restart the server.

The server refuses to start if `SITE_URL` is missing or the site has not been built. It needs a disk that is kept between restarts for `server/data`. The admin's Site content page has sample Terms and Privacy text: replace it with your own first.

## Data and backups

Everything is in `server/data`: the database `doko.db`, `uploads/` and `backups/`. The running server makes a copy of the database every day and keeps the last 14, and makes one more before any database upgrade. `npm run backup` makes one now. Backups do not include `uploads/`, and they sit on the same disk, so also copy the whole folder to another place regularly.

To restore: stop the server, delete `doko.db`, `doko.db-wal` and `doko.db-shm`, copy the backup to `doko.db`, start the server.
