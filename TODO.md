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
- [ ] Pick the next Phase 10 feature from `ROADMAP.md` deliberately (mobile/biometric ZKP, cross-chain routing, VRF juries, ZKP circuit optimization, oracles, PWA deployment).
- [x] Deferred lint-sweep cleanup — done 2026-12-08 (1.1.117): all handler catches now surface `err.response?.data?.error`; `ActionPanel` consolidated to one `runAction` runner.
- [x] Browser-test remaining interactive flows in the dashboard — done 2026-12-08 (1.1.117): full ActionPanel journey verified live via CDP (select card → contribute full amount → finalize → jury verify ×2 → release funds → lifecycle targets), plus socket.io `PROPOSAL_UPDATED` round-trip (3 receipts). Remaining console entries: only intentional success dialogs.
- [ ] Consider surfacing vote gating in the UI: unverified users can click Support and get a 403 alert ("User must be verified to vote"). Feedback is correct but a disabled button + tooltip would be smoother (needs verification state on the dashboard's `User` model — it lives in `IdentityManager` profiles today).
- [ ] Consider extracting the duplicated `VALID_TRANSITIONS_UI` map in `ActionPanel.tsx` (mirrors `src/core/proposalStateMachine.ts`) — a shared `src/shared/` types-only module would remove the duplication; the state machine module itself cannot be bundled (pulls in sqlite `globalStore`).
