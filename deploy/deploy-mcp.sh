#!/usr/bin/env bash
# Build the Epilog MCP server locally and run it on the shared EC2 host under pm2.
# Run from the repo root:
#   bash deploy/deploy-mcp.sh prod   # from main -> https://epilog-mcp.flyziyara.com/mcp
#   bash deploy/deploy-mcp.sh dev    # from dev  -> https://dev-epilog-mcp.flyziyara.com/mcp
# Same rules as deploy.sh: each environment deploys only from its own branch,
# with no uncommitted changes. ALLOW_ANY_BRANCH=1 skips the branch check.
# The server holds no secret: only the Supabase address and publishable key.
# It runs on Epilog's own Node 22 in /opt/epilog-node (see DEPLOY.md), not the host's Node 20.
set -euo pipefail

TARGET="${1:-}"
case "$TARGET" in
  prod) BRANCH="main"; NAME="epilog-mcp";     PORT=4100; HOST_NAME="epilog-mcp.flyziyara.com";     SNIPPET="deploy/Caddyfile.epilog-mcp-snippet" ;;
  dev)  BRANCH="dev";  NAME="epilog-mcp-dev"; PORT=4101; HOST_NAME="dev-epilog-mcp.flyziyara.com"; SNIPPET="deploy/Caddyfile.epilog-mcp-dev-snippet" ;;
  *) echo "Usage: bash deploy/deploy-mcp.sh prod|dev" >&2; exit 1 ;;
esac
REMOTE_DIR="/opt/$NAME"
PUBLIC_URL="https://$HOST_NAME/mcp"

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

# The same public Supabase values the web app uses (.env.local, or .env.<target>.local).
set -a
. ./.env.local
[ -f ".env.$TARGET.local" ] && . "./.env.$TARGET.local"
set +a
: "${VITE_SUPABASE_URL:?missing in .env.local}"
: "${VITE_SUPABASE_PUBLISHABLE_KEY:?missing in .env.local}"
case "$VITE_SUPABASE_PUBLISHABLE_KEY" in sb_secret_*) echo "Refusing: that is a secret key." >&2; exit 1 ;; esac

echo "==> Checking ($TARGET from $current @ $COMMIT)"
(cd mcp-server && npm ci --silent && npm test && npm run build)

echo "==> Uploading to $HOST:$REMOTE_DIR"
ssh -i "$KEY" "$HOST" "test -x /opt/epilog-node/bin/node || { echo Missing /opt/epilog-node, see DEPLOY.md >&2; exit 1; }; sudo mkdir -p $REMOTE_DIR && sudo chown \$(id -un): $REMOTE_DIR"
rsync -az -e "ssh -i $KEY" mcp-server/dist/server.mjs mcp-server/dist/server.mjs.map "$HOST:$REMOTE_DIR/"

# pm2 settings, rewritten on every deploy so they always match this script.
cat > /tmp/$NAME.config.cjs <<EOF
module.exports = {
  apps: [{
    name: '$NAME',
    script: '$REMOTE_DIR/server.mjs',
    cwd: '$REMOTE_DIR',
    // Epilog's own Node 22 (/opt/epilog-node), so the shared Node 20 used by other apps stays as it is.
    interpreter: '/opt/epilog-node/bin/node',
    node_args: '--enable-source-maps',
    max_memory_restart: '200M',
    env: {
      NODE_ENV: 'production',
      EPILOG_ENV: '$TARGET',
      PORT: '$PORT',
      PUBLIC_URL: '$PUBLIC_URL',
      SUPABASE_URL: '$VITE_SUPABASE_URL',
      SUPABASE_PUBLISHABLE_KEY: '$VITE_SUPABASE_PUBLISHABLE_KEY',
      EPILOG_COMMIT: '$COMMIT',
    },
  }],
}
EOF
rsync -az -e "ssh -i $KEY" "/tmp/$NAME.config.cjs" "$HOST:$REMOTE_DIR/ecosystem.config.cjs"
rm -f "/tmp/$NAME.config.cjs"

echo "==> (Re)starting $NAME under pm2"
ssh -i "$KEY" "$HOST" "cd $REMOTE_DIR && pm2 startOrReload ecosystem.config.cjs --update-env && pm2 save >/dev/null && sleep 2 && curl -fsS -H 'Host: $HOST_NAME' http://127.0.0.1:$PORT/healthz"
echo

# Adds the public address to Caddy only if it isn't there yet (see deploy/caddy-site.sh).
. deploy/caddy-site.sh
ensure_caddy_site "$SNIPPET"

echo "==> Done. $TARGET MCP is live at $PUBLIC_URL ($COMMIT)"
