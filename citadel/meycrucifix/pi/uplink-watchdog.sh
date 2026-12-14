#!/usr/bin/env bash
# MeyCrucifix Pi uplink watchdog — self-heal a stalled association.
#
# The Pi's uplink is ethernet-primary with Edimax-5 WiFi fallback
# (NetworkManager autoconnect-priority + route-metric). A stale WiFi
# association can keep a default route while passing no traffic — on
# 2026-12-14 that wedged the board all-ink and the Pi unreachable until a
# manual reboot. This loop probes real reachability of the Supabase REST
# host (from supabase.env, else the default gateway) and reactivates the
# active uplink profile after repeated failures. Install as
# meycrucifix-uplink-watchdog.service (see the .service sibling).
set -u

INTERVAL_S=55
FAIL_LIMIT=2
PI_HOME="/home/will"
ENV_FILE="$PI_HOME/.config/meycrucifix/supabase.env"

PROBE_URL=""
if [ -r "$ENV_FILE" ]; then
  _url=$(grep -E '^SUPABASE_URL=' "$ENV_FILE" 2>/dev/null | head -1 | cut -d= -f2- | tr -d "\"' \r")
  if [ -n "${_url:-}" ]; then
    PROBE_URL="${_url%/}/rest/v1/"
  fi
fi

probe_ok() {
  if [ -n "$PROBE_URL" ]; then
    curl -s -m 6 -o /dev/null "$PROBE_URL"
    return $?
  fi
  local gw
  gw=$(ip route show default 2>/dev/null | awk '{print $3; exit}')
  [ -n "$gw" ] && ping -c 1 -W 3 "$gw" >/dev/null 2>&1
}

reactivate() {
  local dev
  dev=$(ip route show default 2>/dev/null | awk '{print $5; exit}')
  case "$dev" in
    eth0)
      logger -t meycrucifix-uplink "probe failing — reactivating wired uplink"
      nmcli con up "Wired connection 1" >/dev/null 2>&1
      ;;
    wlan0)
      logger -t meycrucifix-uplink "probe failing — reactivating WiFi uplink (Edimax-5)"
      nmcli con up "Edimax-5" >/dev/null 2>&1
      ;;
    *)
      logger -t meycrucifix-uplink "probe failing — reactivating wired then WiFi uplink"
      nmcli con up "Wired connection 1" >/dev/null 2>&1 || nmcli con up "Edimax-5" >/dev/null 2>&1
      ;;
  esac
}

fails=0
while true; do
  if probe_ok; then
    fails=0
  else
    fails=$((fails + 1))
    logger -t meycrucifix-uplink "uplink probe failed ($fails/$FAIL_LIMIT)${PROBE_URL:+: $PROBE_URL}"
    if [ "$fails" -ge "$FAIL_LIMIT" ]; then
      reactivate
      fails=0
      sleep 10
    fi
  fi
  sleep "$INTERVAL_S"
done
