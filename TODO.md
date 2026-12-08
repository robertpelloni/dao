# TODO

Short-term, human-curated. Note: the Executive Protocol's governance sync
(`archive/protocol-bot/src/core/protocol/governance.ts`, archived) could regenerate this file from a TODO/FIXME
grep — that is why it previously contained only grep noise.

- [x] Build the frontend (`cd frontend; npm install; npm run build`) — done and verified 2026-11-19 (build passes; was broken by a missing `src/vite-env.d.ts` and the dead `components/archive/SystemGovernance.tsx`). Re-verified 2026-12-07 (1.1.114) after the dependency-merge + full UI wiring pass; also verified 2026-12-07 root `npm install` + `npm rebuild better-sqlite3` (npm 11's allowScripts gate blocks the native build unless rebuilt explicitly).
- [x] Wire every backend endpoint into the dashboard — done 2026-12-07 (1.1.114): lifecycle transitions, milestone fund release, PoH web-of-trust verification, auto-generate-proposal, auto-provision committees, security-metrics, identity-analytics, cycle history, /summary, treasury pools/intake/allocate. See CHANGELOG 1.1.114 for the endpoint-by-endpoint list.
- [ ] Browser-test the dashboard against a seeded backend — backend smoke-tested 2026-11-19 (built server seeds demo users, login + authenticated API work, unauthenticated = 401); a real browser pass against the dashboard UI is still open.
- [x] Decide the unmounted routers: treasury router mounted on the shared instance; governance router archived to `src/api/routes/archive/` (1.1.113).
- [x] Make `tests/phase10.integration.test.ts` deterministic: pinned jury quorum in the test (1.1.113).
- [x] Clean local `npm install` at repo root + `npx tsc --noEmit` (including tests) at zero errors — done and verified 2026-11-19. The install itself was the blocker, not `@types/supertest`: Semaphore proof v3 vs group/identity v4 peer conflict, and `better-sqlite3` misfiled as a devDependency. Jest is 86/86 across three consecutive runs (test store is in-memory now; the shared `dao.db` file was the flake).
- [ ] Consider a real OS tray icon (systray/Electron) only if the CLI controller in `scripts/tray.ts` proves insufficient — do not add the dependency speculatively.
- [ ] Confirm whether external muse.ai/Gemini/ChatGPT coordination via Edge CDP 9222 is wanted; no such channel is configured in this workspace.
- [x] Phase 10 item shipped 2026-12-08 (1.1.121): **Automated Jury Selection via VRF** — core `src/core/vrf.ts` + draw/verify API + JuryPanel UI + 9 tests, verified live via CDP.
- [ ] Phase 10 next pick: Mobile App (PWA) deployment polish (install prompt + offline status) is the most user-visible; external oracle integration is the next governance-relevant one.
- [x] Tray start surfaces the real outcome — DONE 2026-12-08 (1.1.122): `startDaemon` now reports `✓ Server bound and listening.` or `✗ START FAILED: [FATAL] …` by inspecting the log delta (synchronous poll up to 20s — the CLI-exit and slow-boot traps are documented in the code). Both branches verified live.
- [x] Route smoke script — DONE 2026-12-08 (1.1.122): `scripts/smoke-routes.sh` checks one route per surface (13 checks incl. the VRF jury routes). Run after every daemon restart.
- [x] Phase 10 item shipped 2026-12-08 (1.1.122): **PWA deployment polish** — `PwaStatus` install prompt + offline banner, verified live via CDP.
- [x] Phase 10 item shipped 2026-12-08 (1.1.123): **External oracle integration** — `src/core/oracle.ts` (median aggregation, confidence, staleness), `/oracle/*` routes, `OraclePanel` in the Treasury section, 8 tests.
- [ ] Phase 10 remaining: mobile/biometric ZKP, cross-chain routing polish, ZKP circuit optimization.
- [x] Oracle auto-refresh — DONE 2026-12-08 (1.1.124): `OracleScheduler` (5-min interval, started at server boot), `GET /oracle/status` pipeline telemetry, panel line "Auto-refresh every 5 min — last ran Xs ago", 5 tests. Remaining: swap simulated feeds for real Chainlink/Uniswap TWAP sources.
- [ ] Phase 10 remaining: mobile/biometric ZKP, cross-chain routing polish, ZKP circuit optimization.
- [x] Deferred lint-sweep cleanup — done 2026-12-08 (1.1.117): all handler catches now surface `err.response?.data?.error`; `ActionPanel` consolidated to one `runAction` runner.
- [x] Browser-test remaining interactive flows in the dashboard — done 2026-12-08 (1.1.117): full ActionPanel journey verified live via CDP (select card → contribute full amount → finalize → jury verify ×2 → release funds → lifecycle targets), plus socket.io `PROPOSAL_UPDATED` round-trip (3 receipts). Remaining console entries: only intentional success dialogs.
- [x] Consider surfacing vote gating in the UI — DONE 2026-12-08 (1.1.118): Support/Oppose disabled + tooltip + explanatory note for unverified users. Root cause went deeper: `verifyHuman`/`verifyZKP` never set `isVerified`, so the UI verification flow could never unlock voting at all — fixed at the root (attestation grants verified status; Sybil flags still hard-block), and `useDashboard`'s hardcoded "dave/charlie/alice are verified" mock replaced with the real identity profile.
- [x] Wire Phase 9 cross-chain modules — DONE 2026-12-08 (1.1.118): `src/bridge/relayer.ts` + `src/chains/bridge.ts` had zero routes/UI/tests; now exposed via `/bridge/*` API + "Cross-Chain Bridge" dashboard panel with honest `stub: true` disclosures + 17 contract tests.
- [x] Hardening for `POST /proposals` — DONE 2026-12-08 (1.1.119): required-field validation with 400s, positive budget enforced, server-side id generation; regression tests added (caught a drifting e2e payload).
- [x] Dashboard user switcher — DONE 2026-12-08 (1.1.119): header selector swaps the acting citizen; unverified→verified journey verified live via CDP.
- [x] Persist identity profiles — DONE 2026-12-08 (1.1.120): `identity_profiles` table (JSON blob/user), write-through mutations, load-on-construct. Proven live across a daemon restart; 5 tests in `tests/identityPersistence.test.ts` incl. corrupt-blob resilience.
- [x] `verificationScore` semantics — DONE 2026-12-08 (1.1.120): score = attestation strength (Mock 25 / Endorsement 50 / External 75 / ZKP 100), upgrades only. Test-pinned.
- [ ] Consider extracting the duplicated `VALID_TRANSITIONS_UI` map in `ActionPanel.tsx` (mirrors `src/core/proposalStateMachine.ts`) — a shared `src/shared/` types-only module would remove the duplication; the state machine module itself cannot be bundled (pulls in sqlite `globalStore`).
