#!/usr/bin/env bash
# Mey fleet DNS gate — the ONLY way a dev-fleet hostname gets created or changed.
#
# Fleet tier lives on the VPS (172.105.87.93), NOT Vercel: production names are
# dns.sh's job and stay CNAMEs. Fleet names are A records:
#   dev.<app>.meyempire.com  ->  172.105.87.93  (proxied: false, HTTPS terminates
#   on the VPS nginx; backends ride SSH reverse tunnels from the fleet nodes).
#
#   scripts/fleet-dns.sh <app>       # meyavatar  -> dev.meyavatar.meyempire.com
#   scripts/fleet-dns.sh <fqdn>      # dev.meyavatar.meyempire.com
#
# Gate: the result must match dev.mey<word>.meyempire.com or the call is refused
# BEFORE the Cloudflare API is touched, with the corrected name suggested.
# Idempotent create/repair. Reads CLOUDFLARE_API_TOKEN (env or citadel/.env.local).
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_LOCAL="$HERE/../.env.local"
CF_TOKEN="${CLOUDFLARE_API_TOKEN:-$(grep -m1 '^CLOUDFLARE_API_TOKEN=' "$ENV_LOCAL" 2>/dev/null | cut -d= -f2- || true)}"
: "${CF_TOKEN:?CLOUDFLARE_API_TOKEN not set (see ~/.zshrc / citadel/.env.local)}"
ZONE_ID="${CLOUDFLARE_ZONE_MEYEMPIRE:-$(grep -m1 '^CLOUDFLARE_ZONE_MEYEMPIRE=' "$ENV_LOCAL" 2>/dev/null | cut -d= -f2- || true)}"
: "${ZONE_ID:?CLOUDFLARE_ZONE_MEYEMPIRE not set (see citadel/.env.local)}"

VPS_IP="${FLEET_VPS_IP:-172.105.87.93}"
ARG="${1:?usage: fleet-dns.sh <app|fqdn>}"
ARG="$(echo "$ARG" | tr '[:upper:]' '[:lower:]')"
case "$ARG" in
  dev.*) FQDN="$ARG" ;;
  *.meyempire.com) FQDN="$ARG" ;;
  *) FQDN="dev.$ARG.meyempire.com" ;;
esac

# ---- the gate ---------------------------------------------------------------
# Fleet law: dev.mey<word>.meyempire.com per app, plus the apex board host
# dev.meyempire.com itself (the always-on fleet status page).
if [[ "$FQDN" != "dev.meyempire.com" && ! "$FQDN" =~ ^dev\.mey[a-z0-9-]*\.meyempire\.com$ ]]; then
  echo "✖ '$FQDN' is not a fleet name — fleet law: dev.mey<word>.meyempire.com." >&2
  case "$ARG" in
    mey*) echo "  did you mean:  dev.$ARG.meyempire.com" >&2 ;;
    *)    echo "  did you mean:  dev.mey${ARG%%.*}.meyempire.com" >&2 ;;
  esac
  exit 1
fi

# ---- idempotent create/repair -------------------------------------------------
read -r REC_ID REC_CONTENT REC_PROXIED < <(curl -sf -H "Authorization: Bearer $CF_TOKEN" \
  "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records?name=$FQDN" |
  python3 -c 'import json,sys
r = json.load(sys.stdin)["result"]
if r:
    rec = r[0]
    print(rec["id"], rec["content"], "true" if rec["proxied"] else "false")
else:
    print("-", "-", "-")')

if [ "$REC_ID" = "-" ]; then
  curl -sf -X POST "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records" \
    -H "Authorization: Bearer $CF_TOKEN" -H "Content-Type: application/json" \
    --data "{\"type\":\"A\",\"name\":\"$FQDN\",\"content\":\"$VPS_IP\",\"ttl\":300,\"proxied\":false,\"comment\":\"Mey dev fleet (fleet-dns.sh)\"}" >/dev/null
  echo "✓ created $FQDN -> $VPS_IP (proxied: false)"
elif [ "$REC_CONTENT" != "$VPS_IP" ] || [ "$REC_PROXIED" = "true" ]; then
  curl -sf -X PATCH "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records/$REC_ID" \
    -H "Authorization: Bearer $CF_TOKEN" -H "Content-Type: application/json" \
    --data "{\"type\":\"A\",\"name\":\"$FQDN\",\"content\":\"$VPS_IP\",\"ttl\":300,\"proxied\":false}" >/dev/null
  echo "✓ repaired $FQDN -> $VPS_IP (proxied: false)"
else
  echo "✓ $FQDN already correct"
fi

for i in 1 2 3 4 5 6; do
  DIG_OUT="$(host -t A "$FQDN" 1.1.1.1 2>/dev/null | head -1 || true)"
  case "$DIG_OUT" in *"Domain not found"*|*"NXDOMAIN"*|"") sleep 5 ;; *) break ;; esac
done
echo "  dig: $DIG_OUT"
