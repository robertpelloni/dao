# Release checklist (consolidated 2026-12-13 — shell-down cycle, file-evidence only)

The 1.1.153 CHANGELOG entry says its two operational lessons were "added to
the release checklist", but no such file existed: the procedure was scattered
across CHANGELOG 1.1.153, the HEAD runbook (`HANDOFF.md:25-36`, headed
1.1.129), and TODO DONE-in-tree notes — and the runbook contradicts the newer
lessons in two places (marked STALE below). A shell-capable session must still
run every step live; this file only fixes the scattered-contradictory part.

## Pre-flight (git)
- `git log/status`: `VERSION.md` + `package.json` + `CHANGELOG.md` synchronized.
- Confirm `.daemon.pid` untracked AND ignored (`.gitignore`, 1.1.129 P1:
  never `git checkout --` it — a tracked pidfile restores a stale PID and
  the live daemon keeps the port → `[FATAL] EADDRINUSE`).
- Confirm relay/scratch files (`report.md`, `report-relay-*.md`) still untracked.

## Build + test
- `npm run build:backend` (`tsc -p tsconfig.build.json`). Read the FULL
  `tsc` output — 1.1.154 lesson: a grep-filtered check masked five TS2345s
  in `server.ts` that crashed ts-node boot while tests stayed green.
- `npx jest` — full suite, expect 50 suites incl. `dummy` (CHANGELOG head:
  269/269). NO `--forceExit`: 1.1.137 root fix (afterAll undici + curve
  teardown, `globalTeardown` in `jest.config.js`) retired it. STALE: the HEAD
  runbook still prescribes `--forceExit` for isolated ZKP runs.
- Frontend: `tsc --noEmit`, then `npm run build` (`vite build`).

## Daemon + smoke (physical order matters)
- Restart on :3137 via DIRECT node —
  `node node_modules/ts-node/dist/bin.js src/api/server.ts` with `PORT=3137`.
  STALE: the HEAD runbook's `npx ts-node scripts/tray.ts restart` — 1.1.153
  lesson: `npx` wrappers hang in detached launches on this box.
- Cold start can exceed 90s — wait for the listening log line before smoking
  (1.1.156 operational note).
- `bash scripts/smoke-routes.sh` after EVERY restart — must print the §1b
  version match (live `/health` version == tree `VERSION.md`); a stale healthy
  process serving pre-release code is the 1.1.153 P1 class.
- Playwright `frontend/tests/smoke.spec.ts`: tests 2–3 are STALE (assert
  sidebar buttons + sysgov copy that no longer exist) — rewrite against the
  current anchor nav BEFORE extending with new coverage.

## Release edit
- Bump `VERSION.md` + `package.json` + CHANGELOG entry together (they must
  stay synchronized per every HEAD entry since 1.1.129).

## Never
- Kill by port — kill by identity only (CIM command line must match OUR
  server entry points; foreign owners reported, untouched).
- `setTimeout` in a CLI that exits — it never fires (bitten twice in
  `scripts/tray.ts`); synchronous (`Atomics.wait`) or it silently doesn't happen.
- Vite without `LIQUIDGOV_API_URL=http://localhost:3137` — `/api` 502s.
