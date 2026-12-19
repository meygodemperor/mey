#!/usr/bin/env bash
# Mey DNS gate — the ONLY way a Mey custom domain gets created or changed.
#
# Mechanically enforces the Mey spelling: a subdomain that does not start
# with "mey" is refused BEFORE anything touches the Cloudflare API, with
# the Mey-correct name suggested. "mychess" can never become a record.
#
#   scripts/dns.sh <subdomain> [zone] [--a <ipv4>]
#                                   # zone defaults to meyempire.com
#
# Creates/repairs: CNAME <sub>.<zone> -> cname.vercel-dns.com,
# proxied: false. With --a <ipv4>: A record to a self-hosted origin (VPS
# prod), proxied: false — dns-only, origin terminates TLS. Idempotent.
# Reads CLOUDFLARE_API_TOKEN from env (exported in ~/.zshrc) or
# citadel/.env.local.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_LOCAL="$HERE/../.env.local"
CF_TOKEN="${CLOUDFLARE_API_TOKEN:-$(grep -m1 '^CLOUDFLARE_API_TOKEN=' "$ENV_LOCAL" 2>/dev/null | cut -d= -f2- || true)}"
: "${CF_TOKEN:?CLOUDFLARE_API_TOKEN not set (see ~/.zshrc / citadel/.env.local)}"

SUB="${1:?usage: dns.sh <subdomain> [zone] [--a <ipv4> | --txt <value>]}"
ZONE="meyempire.com"
REC_TYPE="CNAME"
TARGET="cname.vercel-dns.com"
case "${2:-}" in
  --a) REC_TYPE="A"; TARGET="${3:?--a needs an IPv4 address}" ;;
  --txt) REC_TYPE="TXT"; TARGET="${3:?--txt needs a value}" ;;
  "") ;;
  *) ZONE="$2"; case "${3:-}" in
       --a) REC_TYPE="A"; TARGET="${4:?--a needs an IPv4 address}" ;;
       --txt) REC_TYPE="TXT"; TARGET="${4:?--txt needs a value}" ;;
     esac ;;
esac

# ---- the gate ---------------------------------------------------------------
SUB="$(echo "$SUB" | tr '[:upper:]' '[:lower:]')"
if [[ "$SUB" == "_vercel" && "$REC_TYPE" == "TXT" ]]; then
  : # Vercel domain-ownership TXT at apex level (dns.sh _vercel --txt ...)
elif [[ ! "$SUB" =~ ^mey[a-z0-9-]*$ ]]; then
  FIX="$(echo "$SUB" | sed -E 's/^my/Mey/; s/[^a-z0-9-]//g')"
  echo "✖ '$SUB' is not a Mey name — Mey law: brands are Mey-prefixed, one word." >&2
  if [[ "$FIX" == Mey* ]]; then
    echo "  did you mean:  ${FIX,,}.$ZONE" >&2
  fi
  exit 1
fi

# ---- zone id ----------------------------------------------------------------
ZONE_ID=""
case "$ZONE" in
  meyempire.com)
    ZONE_ID="${CLOUDFLARE_ZONE_MEYEMPIRE:-$(grep -m1 '^CLOUDFLARE_ZONE_MEYEMPIRE=' "$ENV_LOCAL" 2>/dev/null | cut -d= -f2- || true)}"
    ;;
esac
if [ -z "$ZONE_ID" ]; then
  ZONE_ID=$(curl -sf -H "Authorization: Bearer $CF_TOKEN" \
    "https://api.cloudflare.com/client/v4/zones?name=$ZONE" |
    python3 -c 'import json,sys; r=json.load(sys.stdin)["result"]; print(r[0]["id"] if r else "")')
fi
: "${ZONE_ID:?zone '$ZONE' not found with this token}"
FQDN="$SUB.$ZONE"

# ---- idempotent create/repair -----------------------------------------------
read -r REC_ID REC_EXISTING_TYPE REC_CONTENT REC_PROXIED < <(curl -sf -H "Authorization: Bearer $CF_TOKEN" \
  "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records?name=$FQDN" |
  python3 -c 'import json,sys
r = json.load(sys.stdin)["result"]
if r:
    rec = r[0]
    print(rec["id"], rec["type"], rec["content"], "true" if rec["proxied"] else "false")
else:
    print("-", "-", "-", "-")')

create_rec() {
  curl -sf -X POST "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records" \
    -H "Authorization: Bearer $CF_TOKEN" -H "Content-Type: application/json" \
    --data "{\"type\":\"$REC_TYPE\",\"name\":\"$SUB\",\"content\":\"$TARGET\",\"proxied\":false,\"comment\":\"Mey deploy (dns.sh)\"}" >/dev/null
}

if [ "$REC_ID" = "-" ]; then
  create_rec
  echo "✓ created $REC_TYPE $FQDN -> $TARGET (proxied: false)"
elif [ "$REC_EXISTING_TYPE" != "$REC_TYPE" ]; then
  curl -sf -X DELETE "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records/$REC_ID" \
    -H "Authorization: Bearer $CF_TOKEN" >/dev/null
  create_rec
  echo "✓ replaced $REC_EXISTING_TYPE $FQDN with $REC_TYPE -> $TARGET (proxied: false)"
elif [ "$REC_CONTENT" != "$TARGET" ] || [ "$REC_PROXIED" = "true" ]; then
  curl -sf -X PATCH "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records/$REC_ID" \
    -H "Authorization: Bearer $CF_TOKEN" -H "Content-Type: application/json" \
    --data "{\"type\":\"$REC_TYPE\",\"name\":\"$SUB\",\"content\":\"$TARGET\",\"proxied\":false}" >/dev/null
  echo "✓ repaired $REC_TYPE $FQDN -> $TARGET (proxied: false)"
else
  echo "✓ $FQDN already correct"
fi

# Propagation is not instant (round 12: immediate dig read NXDOMAIN).
for i in 1 2 3 4 5 6; do
  DIG_OUT="$(host -t "$REC_TYPE" "$FQDN" 2>/dev/null | head -1)"
  case "$DIG_OUT" in *"Domain not found"*|*"NXDOMAIN"*|"") sleep 5 ;; *) break ;; esac
done
echo "  dig: $DIG_OUT"
