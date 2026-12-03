# Deploying Epilog

Two environments, each deployed from its own branch:

| Environment | Branch | Address | Server folder |
|---|---|---|---|
| **prod** | `main` | https://epilog.flyziyara.com | `/var/www/epilog` |
| **dev** | `dev` | https://dev-epilog.flyziyara.com | `/var/www/epilog-dev` |

The `flyziyara.com` addresses are temporary. The real domain will be `epilog.in`:
see [GO-LIVE.md](GO-LIVE.md) for everything to change then.

Both run on the shared EC2 host `3.108.74.113`, alongside todo, aos and ziyar.
Epilog is a static build, so there is **no Node process or pm2 entry** on the
server: Caddy serves the files and handles HTTPS. The dev site shows a **Dev**
badge and asks search engines not to index it. `npm run dev` on a Mac shows **Local**.

## Automatic deploys (GitHub Actions)

Every push deploys itself: `dev` → dev, `main` → prod
(`.github/workflows/deploy.yml`). It runs `deploy/deploy.sh`, and
`deploy/deploy-mcp.sh` when `mcp-server/` changed, so tests and lint still
gate every deploy. It needs one secret, `DEPLOY_SSH_KEY`, and the three public
`VITE_*` values as repository variables (listed at the top of the workflow).
Database changes are still applied by hand, before the push that needs them.

## Everyday workflow (manual, from a Mac)

1. Work on `dev` (or a feature branch merged into `dev`).
2. Deploy and check it on dev:
   ```bash
   bash deploy/deploy.sh dev
   ```
3. When it's ready for prod, release it:
   1. Apply any new database changes to prod and run their checks
      (see `supabase/README.md`). Always before deploying the app.
   2. Add the release to `CHANGELOG.md` on `dev` and commit.
   3. Merge into `main`, deploy, and tag the release:
      ```bash
      git switch main && git merge --ff-only dev && bash deploy/deploy.sh prod
      git tag -a vX.Y.Z -m "Epilog vX.Y.Z" && git switch dev
      ```
   To roll back, deploy an earlier tag: `git switch --detach vX.Y.Z`, then
   `ALLOW_ANY_BRANCH=1 bash deploy/deploy.sh prod`, then `git switch dev`.
   (Database changes are not rolled back by this.)

`deploy.sh` refuses to deploy from the wrong branch or with uncommitted
changes, runs the tests and lint, builds, and rsyncs `dist/` to the server.
No Caddy reload is needed for a normal deploy. If the site's block is missing
from `/etc/caddy/Caddyfile`, the deploy adds it from its snippet
(`deploy/caddy-site.sh`): backup, `caddy validate`, then reload, or the backup
is put back and the deploy stops. Existing blocks are never changed.

## Settings and data

The build reads `VITE_SUPABASE_*` and `VITE_GOOGLE_CLIENT_ID` from `.env.local`.
They are all public values (publishable key and client ID). Never put a secret
key in the app. To give an environment its own settings, add
`.env.dev.local` or `.env.prod.local`: they override `.env.local` for that build.

**For now, dev and prod use the same Supabase project and Google client**, so
they share user accounts and data. Use test data on dev. A separate dev database
needs another Supabase project (see the notes in the repo history / ask before
creating one: the free plan allows two active projects).

## One-time setup (done)

1. Caddy site blocks from `deploy/Caddyfile.epilog-snippet` (prod) and
   `deploy/Caddyfile.epilog-dev-snippet` (dev) appended to `/etc/caddy/Caddyfile`,
   then `caddy validate` and `systemctl reload caddy`. Previous versions are backed
   up next to it as `Caddyfile.bak.<timestamp>`.
2. DNS at GoDaddy (`flyziyara.com`): **A records** `epilog`, `dev-epilog`, `epilog-mcp` and `dev-epilog-mcp` → `3.108.74.113`.
   Caddy issues each certificate automatically once the record resolves.
3. Google Cloud (project `epilog-516507`) → Clients → "Epilog web (Supabase)":
   both addresses added to Authorized JavaScript origins, so Google's sign-in
   button works on each site.

## Moving to epilog.in, and going live

See [GO-LIVE.md](GO-LIVE.md): every temporary address and shortcut, and what
to change when we move to our own domain and open Epilog to customers.
