# Going live: the checklist

Epilog runs on temporary addresses and a shared setup for now. This file
lists everything to change when we move to our own domain (`epilog.in`), and
when we open Epilog to real customers. Keep it up to date: whenever we add
something temporary, add it here.

## What's temporary today

| What | Today | When we go live |
|---|---|---|
| Web app (prod) | `epilog.flyziyara.com` | `epilog.in` |
| Web app (dev) | `dev-epilog.flyziyara.com` | `dev.epilog.in` |
| MCP server (prod) | `epilog-mcp.flyziyara.com/mcp` | `mcp.epilog.in/mcp` |
| MCP server (dev) | `dev-epilog-mcp.flyziyara.com/mcp` | `dev-mcp.epilog.in/mcp` |
| DNS | GoDaddy, `flyziyara.com`: A records `epilog`, `dev-epilog`, `epilog-mcp`, `dev-epilog-mcp` → `3.108.74.113` | Records on `epilog.in` |
| Server | Shared EC2 host `3.108.74.113`, with todo, aos and ziyar | Decide: keep sharing, or a host of Epilog's own |
| Deploy key | GitHub secret `DEPLOY_SSH_KEY` is the shared host's `openwa-key.pem` (reaches every app on it) | A deploy-only key and user that can write only Epilog's folders |
| Database | One Supabase project (`pucmikfkjjxfdoznhqli`, free plan); dev and prod are two schemas in it, sharing sign-in | Separate dev project; prod on a paid plan |
| "Allow access" page | One for both environments (Supabase sends every AI app to one Site URL) | Each environment its own, once dev has its own Supabase project |
| Google sign-in | Google consent screen in **Testing**, only approved accounts | Published to **Production** and verified |
| Release tags | Created by hand on GitHub (this setup can't push tags) | Same, or allow tag pushes |

## 1. Moving to epilog.in

Do it on dev first, check everything, then prod.

1. **DNS** at the `epilog.in` registrar: A records for `@` (epilog.in),
   `www`, `dev`, `mcp` and `dev-mcp` → the server's address.
2. **Caddy** on the server: change the address in each `deploy/Caddyfile.*-snippet`.
   The next deploy adds any site block that's missing (`deploy/caddy-site.sh`:
   back up, validate, reload, or put the backup back). It never edits a block
   that's already there, so the old-address redirects below are added by hand.
   - `www.epilog.in` → redirect to `epilog.in`.
   - Old web addresses (`epilog.flyziyara.com`, `dev-epilog.flyziyara.com`) →
     permanent redirect to the new ones.
   - Old MCP addresses: **keep serving them** for a while (don't redirect).
     People's AI apps have the old address saved, and sign-in for a connector
     is tied to its exact address. Tell users to re-add the connector with the
     new address, then remove the old blocks.
3. **Code**: change every address in one commit. Find them all with
   `git grep -n flyziyara`. Today that is:
   - `src/config/environmentRules.ts` (the MCP address people paste) and `tests/environment.test.ts`
   - `deploy/deploy.sh`, `deploy/deploy-mcp.sh` (`HOST_NAME`, `URL`), the Caddy snippets
   - `.github/workflows/deploy.yml` (comment), `mcp-server/src/config.ts` (comment)
   - `deploy/DEPLOY.md`, `supabase/README.md`, `CHANGELOG.md`, this file
   The MCP server takes its public address from `PUBLIC_URL`, set by
   `deploy-mcp.sh`, so a redeploy picks the new one up.
4. **Supabase** → Authentication → URL Configuration: set **Site URL** to the
   new prod address and add the new addresses to **Redirect URLs**. The OAuth
   Server's Authorization Path (`/oauth/consent`) stays the same.
5. **Google Cloud** (project `epilog-516507`):
   - Clients → "Epilog web (Supabase)": add the new addresses to Authorized
     JavaScript origins (keep the old ones until the redirects are done).
   - OAuth consent screen (Branding): Authorized domains `epilog.in`, home page,
     privacy policy and terms links on the new domain.
6. **Check**: sign in on each site, connect an AI app to each MCP address and
   save an Entry, and run the release checks in `DEPLOY.md`.

## 2. Opening to customers

Before anyone outside the test group signs in:

- **Google sign-in**: publish the consent screen from Testing to Production
  and complete Google's verification (app name, logo, domain, privacy policy).
  Remove the "early testing, approved accounts only" note (`testingNote` in
  `src/config/labels.ts`).
- **Legal pages**: privacy policy and terms on the site, linked from the
  footer and the Google consent screen. Say what we store (people's own words)
  and that only they can read it.
- **People's data**: a way to download their log and to delete their account
  and everything in it.
- **Database**: prod on a paid Supabase plan (free projects pause when idle,
  and have no point-in-time backups). Give dev its own project, which also gives
  each environment its own "Allow access" page.
- **Server and deploys**: a deploy-only SSH key and user, replacing the shared
  host key in GitHub; make sure pm2 restarts the MCP server after a reboot
  (`pm2 startup` once, then `pm2 save` after deploys, which the script does).
  Consider a host of Epilog's own.
- **GitHub**: protect `main`, and make prod deploys wait for approval
  (a GitHub environment with a required reviewer).
- **Watching it**: uptime checks on the four addresses, and error reporting for
  the web app and the MCP server.
- **MCP server**: limits on how often one account can call it.
- **Search**: a `robots.txt` and sitemap for prod (dev already asks not to be indexed).

## Done so far

- 2026-12-02: `epilog`, `dev-epilog`, `dev-epilog-mcp` DNS records and Caddy blocks; Google JavaScript origins for both web addresses.
- 2026-12-03: `epilog-mcp` DNS record added; v0.2.0 released to prod.
- 2026-12-03: deploys add their own Caddy site block when it's missing.
