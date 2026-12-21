#!/usr/bin/env bash
# Route smoke test — verify the DAEMON ROUTES, not just /health.
#
# WHY: /health can answer while the deployed code lacks a route (a stale
# daemon served old code for hours on 2026-12-08 while /health said OK), and a
# tray "start" can report success while the process died on EADDRINUSE. This
# script curls one representative endpoint per major surface so a
# wrong-version or half-wired daemon is caught in seconds.
#
# Usage: ./scripts/smoke-routes.sh [BASE_URL]   (default http://localhost:3137)
set -u
BASE="${1:-http://localhost:3137}"
FAIL=0

pass() { echo "PASS  $1"; }
fail() { echo "FAIL  $1 — $2"; FAIL=1; }

# 1. Health (proves the process is up at all)
HEALTH=$(curl -s -m 5 "$BASE/health")
echo "$HEALTH" | grep -q '"status":"OK"' && pass "GET /health ($HEALTH)" || fail "GET /health" "no OK response"

# 1b. Version match (catches stale-build masking: a healthy old daemon
# serving pre-release code while /health says OK — the 1.1.153 P1 class).
# /health returns {"status":"OK","version":"<VERSION.md>"} from the RUNNING
# build, so compare it against the working-tree VERSION.md.
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
EXPECTED_VERSION="$(tr -d ' \r\n\t' < "$SCRIPT_DIR/../VERSION.md" 2>/dev/null)"
LIVE_VERSION="$(echo "$HEALTH" | sed -n 's/.*"version":"\([^"]*\)".*/\1/p')"
if [ -z "$EXPECTED_VERSION" ]; then
  fail "version check" "cannot read VERSION.md next to the script"
elif [ -z "$LIVE_VERSION" ]; then
  fail "version check" "daemon /health reported no version ($HEALTH)"
elif [ "$LIVE_VERSION" = "$EXPECTED_VERSION" ]; then
  pass "version match ($LIVE_VERSION)"
else
  fail "version check" "daemon serves $LIVE_VERSION but tree is $EXPECTED_VERSION — stale build?"
fi

# 2. Auth (issues the token every protected route needs)
TOKEN=$(curl -s -m 5 -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d '{"userId":"alice"}' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
[ -n "$TOKEN" ] && pass "POST /auth/login" || fail "POST /auth/login" "no token"
AUTH="Authorization: Bearer $TOKEN"

check() { # method path body [expect]
  local METHOD=$1 PATH_=$2 BODY=$3 EXPECT=${4:-200}
  local CODE
  CODE=$(curl -s -m 5 -o /dev/null -w '%{http_code}' -X "$METHOD" "$BASE$PATH_" \
    -H 'Content-Type: application/json' -H "$AUTH" ${BODY:+-d "$BODY"})
  [ "$CODE" = "$EXPECT" ] && pass "$METHOD $PATH_ ($CODE)" || fail "$METHOD $PATH_" "got $CODE want $EXPECT"
}

# 3. One route per major surface (bare paths — the Vite proxy strips /api)
check GET  '/proposals'                       ''                    200
check GET  '/committees'                      ''                    200
check GET  '/users'                           ''                    200
check GET  '/treasury/balance'                ''                    200
check GET  '/treasury/safes'                  ''                    200
check GET  '/governance/cycle'                ''                    200
check GET  '/governance/security-metrics'     ''                    200
check GET  '/identity/alice/breakdown'        ''                    200
check GET  '/bridge/status'                   ''                    200
check GET  '/tasks'                           ''                    200
check GET  '/summary'                         ''                    200

# 4. VRF jury routes (Phase 10 — added 1.1.121, the surface a stale daemon missed)
check GET  '/proposals/vrf-demo-1/milestones/m1/jury-verify' ''     200

# 5. Notification bell (1.1.154 — proves the subscribe/unseen wire is live)
check GET  '/notifications/smoke-user'              ''              200

# 6. Delegate comparison (1.1.156 — Tally's "Compare"; auth-guarded like /delegators)
check GET  '/delegates/compare?ids=alice,bob&subject=dev' ''       200

echo
if [ "$FAIL" = "0" ]; then
  echo "ALL ROUTES OK against $BASE"
else
  echo "ROUTE FAILURES against $BASE — is the daemon running the current build?"
fi
exit $FAIL
