# Deploying Epilog (epilog.flyziyara.com)

Temporary domain: `epilog.flyziyara.com`. The real domain will be `epilog.in`.

Runs on the shared EC2 host `3.108.74.113`, alongside todo, aos and ziyar
(`*.flyziyara.com`). Epilog is a static build, so there is **no Node process or
pm2 entry** on the server: Caddy serves the files in `/var/www/epilog` and
handles HTTPS.

## Redeploy (after any change)

```bash
bash deploy/deploy.sh
```

Runs the tests and lint, builds locally, then rsyncs `dist/` to
`/var/www/epilog`. No Caddy reload needed.

The build reads `VITE_SUPABASE_*` and `VITE_GOOGLE_CLIENT_ID` from `.env.local`.
They are all public values (publishable key and client ID). Never put a secret
key in the app.

## One-time setup

1. Site block from `deploy/Caddyfile.epilog-snippet` appended to
   `/etc/caddy/Caddyfile`, then `caddy validate` and `systemctl reload caddy`.
   The previous Caddyfile is backed up next to it as `Caddyfile.bak.<timestamp>`.
2. DNS at GoDaddy (`flyziyara.com`): **A record** `epilog` → `3.108.74.113`.
   Caddy issues the certificate automatically once it resolves.
3. Google Cloud (project `epilog-516507`) → Clients → "Epilog web (Supabase)":
   `https://epilog.flyziyara.com` added to Authorized JavaScript origins, so
   Google's sign-in button works on the live site.

## Moving to epilog.in later

1. Add the DNS records for `epilog.in`.
2. Change the site address in `/etc/caddy/Caddyfile` (and the snippet), then
   `sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy`.
3. Add `https://epilog.in` to the Google client's JavaScript origins.
4. Update the final message in `deploy/deploy.sh` and this file.
