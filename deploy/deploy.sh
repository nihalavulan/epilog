#!/usr/bin/env bash
# Build Epilog locally and upload it to the shared EC2 host.
# Run from the repo root:
#   bash deploy/deploy.sh prod   # from the main branch -> https://epilog.flyziyara.com
#   bash deploy/deploy.sh dev    # from the dev branch  -> https://dev-epilog.flyziyara.com
# Each environment only deploys from its own branch, with no uncommitted changes,
# so what's live always matches a commit. ALLOW_ANY_BRANCH=1 skips the branch check.
set -euo pipefail

TARGET="${1:-}"
case "$TARGET" in
  prod) BRANCH="main"; REMOTE_DIR="/var/www/epilog";     URL="https://epilog.flyziyara.com";     SNIPPET="deploy/Caddyfile.epilog-snippet" ;;
  dev)  BRANCH="dev";  REMOTE_DIR="/var/www/epilog-dev"; URL="https://dev-epilog.flyziyara.com"; SNIPPET="deploy/Caddyfile.epilog-dev-snippet" ;;
  *) echo "Usage: bash deploy/deploy.sh prod|dev" >&2; exit 1 ;;
esac

HOST="${DEPLOY_HOST:-ubuntu@3.108.74.113}"
KEY="${DEPLOY_KEY:-$HOME/Downloads/openwa-key.pem}"

current="$(git rev-parse --abbrev-ref HEAD)"
if [ "$current" != "$BRANCH" ] && [ "${ALLOW_ANY_BRANCH:-}" != "1" ]; then
  echo "Refusing to deploy $TARGET from '$current'. Switch to '$BRANCH' first." >&2
  exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
  echo "Refusing to deploy with uncommitted changes. Commit or stash them first." >&2
  exit 1
fi
COMMIT="$(git rev-parse --short HEAD)"

echo "==> Checking ($TARGET from $current @ $COMMIT)"
npm test
npm run lint

echo "==> Building"
# --mode loads .env.<target>.local on top of .env.local, if that file exists
# (for example, a separate Supabase project for dev later).
npx tsc -b
VITE_APP_ENV="$TARGET" npx vite build --mode "$TARGET"

echo "==> Uploading dist/ to $HOST:$REMOTE_DIR"
ssh -i "$KEY" "$HOST" "sudo mkdir -p $REMOTE_DIR && sudo chown \$(id -un): $REMOTE_DIR"
rsync -az --delete -e "ssh -i $KEY" dist/ "$HOST:$REMOTE_DIR/"

# Adds the site to Caddy only if it isn't there yet (see deploy/caddy-site.sh).
. deploy/caddy-site.sh
ensure_caddy_site "$SNIPPET"

echo "==> Done. $TARGET is live at $URL ($COMMIT)"
