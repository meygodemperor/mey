#!/usr/bin/env bash
# Mey brand guard — mechanically flags forbidden "my"-spelled brand names
# across the whole repo. REPORTS ONLY: it never rewrites anything.
#
#   scripts/brand-guard.sh [paths...]
#
# Flags (case-insensitive): mychess / my_chess / my-chess, myavatar,
# mygateway, myempire, mygod, myhero, mycult, myfoundry, mybuddy,
# myvanguard — plus two-word Pascal lockups (My Chess, Mey Avatar).
# Lowercase spaced English ("my avatar uses") is legitimate prose and is
# NOT flagged. Law: /mey/.opencode/skills/mey-brand-law (single source).
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

# Case-insensitive no-space compounds (mychess, MyChess, MYCHESS) and
# separator compounds (my_chess, my-chess). Spaced lowercase English
# ("my empire here on earth") is legitimate prose and is NOT flagged.
FORBIDDEN='\bmy(chess|avatar|gateway|empire|god|hero|cult|foundry|buddy|vanguard)s?\b'
FORBIDDEN_SEP='\bmy[-_](chess|avatar|gateway|empire|god|hero|cult|foundry|buddy|vanguard)s?\b'
# Case-sensitive Pascal two-word lockups (Mey Empire, My Chess, Mey Avatar).
FORBIDDEN2='\b(Mey|My) (Chess|Avatar|Gateway|Empire|God|Hero|Cult|Foundry|Buddy|Vanguard)\b'

# Law texts quote the forbidden forms as examples — not scanned. The two
# gate scripts contain the patterns by necessity.
EXCLUDES=( ':!.opencode' ':!citadel/scripts/brand-guard.sh' ':!citadel/scripts/dns.sh' )

# Compounds (mychess, my_chess, my-chess) — case-insensitive. Spaced
# lowercase English is impossible in these by construction.
# Lockups ("Mey Empire", "My Chess") — case-SENSITIVE, run separately:
# a case-insensitive lockup scan would flag legitimate prose ("my empire").
if [ $# -gt 0 ]; then
  PATHS=( "$@" )
else
  PATHS=( "." )
fi
MATCHES="$(
  { git grep -IinE -e "$FORBIDDEN" -e "$FORBIDDEN_SEP" -- "${PATHS[@]}" "${EXCLUDES[@]}" 2>/dev/null || true
    git grep -InE -e "$FORBIDDEN2" -- "${PATHS[@]}" "${EXCLUDES[@]}" 2>/dev/null || true; } | sort -u
)"

if [ -n "$MATCHES" ]; then
  echo "✖ Mey brand guard — forbidden spellings found (report-only; fix agent/doc files now, fold product-code fixes into normal feature work):" >&2
  echo "$MATCHES" | sed 's/^/    /' >&2
  exit 1
fi

echo "✓ brand guard clean — every Mey name is Mey-prefixed"
