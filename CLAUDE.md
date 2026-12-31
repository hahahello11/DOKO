# Working on this project

- **Real data:** `server/data` is the owner's. Never run tests, experiments or migrations on it. Set `DATA_DIR` to a temporary folder. The dev server uses the real folder and restarts when server files change, so change server code in a separate worktree.
- **Private:** never print or commit `.env`. The repository is public.
- **Everything visible is editable.** New wording or settings need a default in `src/data/site.js`, a field in `src/admin/SiteContent.jsx`, and a rule in `server/validate.js` if the type is new. Lines added under `words` get their field by themselves.
- **Live site:** once dokotour.com runs on Render, every merge into `main` goes live by itself after the checks pass. The live database is on Render, not in this folder.
- **Ask first** about design choices, and before merging, deploying or sending real email.
- **Look:** quiet, premium, large serif headings. Each home page section starts with the thin chapter line. Movement stops for visitors who ask for reduced motion.
- **Database changes:** raise `SCHEMA` in `server/db.js`. Existing databases are backed up first.
- **Prices** come only from `src/lib/estimate.js`, addresses only from `src/lib/routes.js`. The browser and the server share both.
- **Before finishing:** `npm run check`, then look at the change in a browser at phone and desktop size.
