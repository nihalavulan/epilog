# Sourced by deploy.sh and deploy-mcp.sh. Makes sure the server's Caddy config
# has the site block for an address, adding it from a deploy/Caddyfile.*-snippet
# file if it's missing. Never changes a block that's already there.
#
# The server is shared with other apps, so a change is made carefully:
# back up /etc/caddy/Caddyfile, append the block, `caddy validate`, and reload
# only if that passes. If it fails, the backup is put back and the deploy stops.
#
# Needs $KEY (ssh key file) and $HOST (user@address).

# The site address a snippet defines: its first line that opens a block.
caddy_site_of() {
  awk '!/^[[:space:]]*#/ && /\{[[:space:]]*$/ { print $1; exit }' "$1"
}

ensure_caddy_site() {
  local snippet="$1" site
  site="$(caddy_site_of "$snippet")"
  if [ -z "$site" ]; then
    echo "No site address found in $snippet" >&2
    return 1
  fi

  if ssh -i "$KEY" "$HOST" "sudo grep -qE '^[[:space:]]*${site//./\\.}[[:space:]]*\{' /etc/caddy/Caddyfile"; then
    echo "==> Caddy already serves $site"
    return 0
  fi

  echo "==> Adding $site to Caddy (from $snippet)"
  rsync -az -e "ssh -i $KEY" "$snippet" "$HOST:/tmp/epilog-caddy-snippet"
  ssh -i "$KEY" "$HOST" 'set -eu
    backup="/etc/caddy/Caddyfile.bak.$(date +%Y%m%d%H%M%S)"
    sudo cp /etc/caddy/Caddyfile "$backup"
    { echo; cat /tmp/epilog-caddy-snippet; } | sudo tee -a /etc/caddy/Caddyfile >/dev/null
    rm -f /tmp/epilog-caddy-snippet
    if sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1; then
      sudo systemctl reload caddy
      echo "Caddy reloaded. Backup: $backup"
    else
      sudo cp "$backup" /etc/caddy/Caddyfile
      echo "Caddy rejected the new block, so the previous config was put back." >&2
      exit 1
    fi'
}
