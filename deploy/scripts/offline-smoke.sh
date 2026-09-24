#!/usr/bin/env bash
# T-OFF-01 skeleton (W02-07): start the stack under the `offline` profile, prove that every network is
# internal and that no runtime container can reach the internet, then run the in-network smoke runner.
#
#   deploy/scripts/offline-smoke.sh            # from the repository root (Linux, macOS, Git Bash)
#
# Uses a separate Compose project (kanoonsetu-offline) and removes it, with its volume, afterwards.
# Passwords come from deploy/.env if it exists; otherwise throwaway ones are generated in memory only.
set -euo pipefail

cd "$(dirname "$0")/.."
export KS_EDGE_INTERNAL=true
export KS_HTTP_PORT="${KS_OFFLINE_HTTP_PORT:-18080}"
project="kanoonsetu-offline"
if [[ ! -f .env ]]; then
  : "${KS_DB_OWNER_PASSWORD:=$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))' 2>/dev/null || python -c 'import secrets; print(secrets.token_urlsafe(24))')}"
  : "${KS_DB_APP_PASSWORD:=$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))' 2>/dev/null || python -c 'import secrets; print(secrets.token_urlsafe(24))')}"
  export KS_DB_OWNER_PASSWORD KS_DB_APP_PASSWORD
fi

compose() { docker compose -p "$project" --profile offline "$@"; }
# shellcheck disable=SC2329  # invoked by the EXIT trap below
cleanup() { compose down -v --remove-orphans >/dev/null 2>&1 || true; }
trap cleanup EXIT

failures=0
fail() { echo "FAIL  $*"; failures=$((failures + 1)); }
pass() { echo "PASS  $*"; }

echo "== T-OFF-01 skeleton, $(date -u +%Y-%m-%dT%H:%M:%SZ), docker $(docker version --format '{{.Server.Version}}')"
echo "== git $(git rev-parse --short HEAD 2>/dev/null || echo unknown)"
compose up -d --build --wait db api proxy

echo "== networks (every one must be internal)"
nets=$(docker network ls --filter "label=com.docker.compose.project=$project" --format '{{.Name}}' | sort)
[[ -n "$nets" ]] || fail "no networks found for project $project"
for net in $nets; do
  internal=$(docker network inspect -f '{{.Internal}}' "$net")
  if [[ "$internal" == "true" ]]; then pass "network $net internal=true"; else fail "network $net internal=$internal"; fi
done

echo "== egress from each runtime container (every attempt must fail)"
probe='import socket, sys
try:
    socket.create_connection(("1.1.1.1", 443), timeout=5).close()
except OSError:
    sys.exit(0)
sys.exit(1)'
if compose exec -T api python -c "$probe"; then pass "api: TCP 1.1.1.1:443 blocked"; else fail "api reached the internet"; fi
if compose exec -T db sh -c 'getent hosts example.org >/dev/null'; then fail "db resolved example.org"; else pass "db: DNS blocked"; fi
if compose exec -T proxy wget -q -T 5 -O /dev/null http://1.1.1.1/ 2>/dev/null; then fail "proxy reached the internet"; else pass "proxy: HTTP 1.1.1.1 blocked"; fi

echo "== in-network runner"
if compose run --rm --no-deps offline-runner; then pass "offline-runner"; else fail "offline-runner"; fi

if [[ $failures -eq 0 ]]; then echo "== RESULT: PASS"; else echo "== RESULT: FAIL ($failures)"; fi
exit $(( failures > 0 ))
