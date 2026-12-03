# Working on Epilog

- Work on `dev`, commit and push. Every push deploys itself (GitHub Actions):
  `dev` → https://dev-epilog.flyziyara.com, `main` → https://epilog.flyziyara.com.
  The owner tests on the deployed sites, not on localhost: after a push, wait
  for the deploy check and open the dev site to confirm.
- "Release" means: apply new `supabase/schema` files to prod and run their
  checks (supabase/README.md), add the release to CHANGELOG.md, then merge
  `dev` into `main` (fast-forward) and push. Tags are made by hand on GitHub.
- Anything temporary (an address, a shared key, a shortcut to fix before
  customers) goes in deploy/GO-LIVE.md, in the same commit that adds it.
- Copy goes in src/config/labels.ts; rules worth testing go in `*Rules.ts`
  files with tests in tests/. Check with `npm test`, `npm run lint` and `npx tsc -b`.
- `/preview/log` on dev shows the log with 120 days of sample data (never on prod).
