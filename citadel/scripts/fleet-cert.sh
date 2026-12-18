#!/usr/bin/env bash
# fleet-cert — issue/expand the multi-SAN fleet certificate on the VPS.
#
# One cert (meyempire-dev) covers every dev.<app>.meyempire.com name in
# scripts/fleet.tsv — fleet names are per-app (dev.<app>), not a single
# wildcard label, so they ride one SAN list instead. DNS-01 via the
# Cloudflare plugin; the API token is piped from citadel/.env.local into
# /root/.cloudflare-token on the VPS and never printed.
#
#   scripts/fleet-cert.sh            # all fleet.tsv names (+ --expand)
#   scripts/fleet-cert.sh <slug>…    # just these slugs
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_LOCAL="$HERE/../.env.local"

if [ $# -gt 0 ]; then
  NAMES=""
  for slug in "$@"; do
    fqdn="$(awk -F'\t' -v s="$slug" '$1==s || $1=="mey"s {print $6}' "$HERE/fleet.tsv")"
    [ -n "$fqdn" ] || { echo "unknown slug: $slug" >&2; exit 1; }
    NAMES="$NAMES -d $fqdn"
  done
else
  NAMES="$(awk -F'\t' '!/^#/ && NF>=6 {printf " -d %s", $6}' "$HERE/fleet.tsv")"
fi

echo "cert SANs:$NAMES -d dev.meyempire.com"

# token -> VPS /root/.cloudflare-token (0600), value never printed
python3 - "$ENV_LOCAL" <<'PY' | ssh -o ConnectTimeout=10 vps 'sudo install -m 600 /dev/stdin /root/.cloudflare-token && echo token-installed'
import sys
env = {}
for line in open(sys.argv[1]):
    if "=" in line and not line.startswith("#"):
        k, v = line.rstrip("\n").split("=", 1)
        env[k.strip()] = v.strip()
tok = env.get("CLOUDFLARE_API_TOKEN", "")
assert tok, "CLOUDFLARE_API_TOKEN missing in .env.local"
sys.stdout.write(f"dns_cloudflare_api_token = {tok}\n")
PY

ssh -o ConnectTimeout=10 vps "sudo certbot certonly --dns-cloudflare --dns-cloudflare-credentials /root/.cloudflare-token \
  --cert-name meyempire-dev --expand --non-interactive --agree-tos \
  --email admin@meyempire.com --deploy-hook 'systemctl reload nginx' \
  --preferred-chain 'ISRG Root X1' $NAMES -d dev.meyempire.com && sudo certbot certificates 2>/dev/null | sed -n '/meyempire-dev/,/^$/p' | head -8"
echo "✓ fleet certificate issued/expanded on vps (certbot timer auto-renews)"
