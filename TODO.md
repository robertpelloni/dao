# TODO

## Short-term tasks

- [ ] smoke-routes.sh: verify daemon /version matches VERSION.md (catch stale-build masking automatically)
- [x] Notification registry persistence — DONE 2026-12-09 (1.1.155): notification_state table, write-through registry, restart-survival proven in tests/notificationsPersistence.test.ts

## Parity gaps (PARITY.md directive, 2026-12-09)

- [x] Notification bell + proposal subscriptions (1.1.154)
- [x] Compare delegates (1.1.156)
- [ ] Linked safes / custody map on treasury
- [ ] Proposal raw-calldata fold-down ("show details")
- [ ] Multi-space proposal merge + space dropdown (Snapshot pattern)
- [ ] Whitelabel config: lock Power toggle per deployment
- [x] Parity layout pass 1: Tally-pattern Home (stat boxes + recent proposals + Rising Delegates + participation) — DONE 2026-12-09 (1.1.149)
- [x] Parity layout pass 2: Snapshot-style proposal filters — DONE 2026-12-09 (1.1.150): status dropdown + label chips + 300ms debounced search, composing filters, explicit empty state.
- [ ] Extract useProposalFilters hook (ProposalList cc advisory)
- [x] Parity layout pass 3: proposal decision screen — DONE 2026-12-09 (1.1.151): effects block (what changes if it passes), specs behind a fold, status+results first, vote controls LAST.
- [x] Proposal detail niceties: DONE 2026-12-09 (1.1.152): proposer line + For/Against sentiment + votingEndsAt countdown (7-day default window on creation, honest when unconfigured)

## Historical: human-curated log (pre-2026-12-09)

Short-term, human-curated. Note: the Executive Protocol's governance sync
(`archive/protocol-bot/src/core/protocol/governance.ts`, archived) could regenerate this file from a TODO/FIXME
grep — that is why it previously contained only grep noise.

- [x] Build the frontend (`cd frontend; npm install; npm run build`) — done and verified 2026-11-19 (build passes; was broken by a missing `src/vite-env.d.ts` and the dead `components/archive/SystemGovernance.tsx`). Re-verified 2026-12-07 (1.1.114) after the dependency-merge + full UI wiring pass; also verified 2026-12-07 root `npm install` + `npm rebuild better-sqlite3` (npm 11's allowScripts gate blocks the native build unless rebuilt explicitly).
- [x] Wire every backend endpoint into the dashboard — done 2026-12-07 (1.1.114): lifecycle transitions, milestone fund release, PoH web-of-trust verification, auto-generate-proposal, auto-provision committees, security-metrics, identity-analytics, cycle history, /summary, treasury pools/intake/allocate. See CHANGELOG 1.1.114 for the endpoint-by-endpoint list.
- [x] Browser-test the dashboard against a seeded backend — **verified 2026-12-08 (1.1.136) via self-launched headless Edge (CDP_PORT=9223)**: all 8 major views click through clean (zero console errors / uncaught exceptions / failed XHR). REMAINING: action-button sweep blocked by confirm() dialogs (see below).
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
- [x] Oracle auto-refresh — DONE 2026-12-08 (1.1.124): `OracleScheduler` (5-min interval, started at server boot), `GET /oracle/status` pipeline telemetry, panel line "Auto-refresh every 5 min — last ran Xs ago", 5 tests.
- [x] Real oracle feeds — DONE 2026-12-08 (1.1.125): `HttpOracleFeed` (CoinGecko) behind the `OracleFeed` interface with bulk `fetchPrices` (rate-limit fix found live), `RateReport.sources`, panel source tooltips, 12 tests. Also fixed the floating-promise daemon crash (P1) and the Vite proxy 502.
- [x] Cross-chain routing polish — DONE 2026-12-08 (1.1.126): `ChainLedger` (real local-ledger routing with conservation + validation), `GET /bridge/treasury` (breakdown + oracle USD equivalents), `POST /bridge/route`, `TreasuryRouting` card in the Bridge panel, 8 tests. `/bridge/sync-treasury` no longer returns the fake 0.
- [x] Mobile/biometric ZKP — DONE 2026-12-08 (1.1.127): `BiometricVerifier` (real challenge TTL + single-use replay protection + ceremony binding; signature check honestly disclosed as simulated), `/identity/:id/biometric-challenge` + `/identity/:id/verify-biometric`, real WebAuthn ceremony in the UI with feature detection + hung-ceremony timeout (P1 fix), 9 tests.
- [x] ZKP circuit optimization — DONE 2026-12-08 (1.1.128): artifact warm-up at boot (`[zkp] Artifacts warmed in 1511ms`), membership-fingerprint group cache in the worker (O(n)-per-proof rebuild eliminated), string→BigInt coercion at the tree boundary, 4 tests. **Phase 10 board is now CLEAN.**
- [x] `tray restart` + orphan self-healing — DONE 2026-12-08 (1.1.129): root cause of the thrice-repeated orphans found (git-tracked `.daemon.pid` restored stale PIDs on release; now untracked), `restartDaemon`'s setTimeout trap fixed (it only ever stopped), and `reclaimPortIfOurs` auto-reclaims our own orphan (identity-checked via CIM command line; foreign owners untouched). Both flows live-verified.
- [x] Dashboard blocking confirm() dialogs -> inline ConfirmActionButton (DONE 2026-12-08, 1.1.138): zero window.confirm() left; handlers' alerts -> inline error banners.
- [x] Replace remaining alert() calls with non-blocking toasts — DONE 2026-12-08 (1.1.139): notify.ts + ToastHost.tsx; zero alert()/confirm() left in frontend.
- [x] Interactive action-button sweep wedge — FIXED 2026-12-08 (1.1.139): root cause was success-path alert() dialogs (not crypto/API). Full sweep now completes end-to-end.
- [ ] jest open-handle fix for isolated ZKP runs (currently documented `--forceExit`; root cause is snarkjs/undici keep-alive sockets).
- [ ] Next milestone: define from product vision (Phase 10 short-horizon board is CLEAN; candidates: production deployment hardening, real contract integration, external-audit prep).
- [x] Deferred lint-sweep cleanup — done 2026-12-08 (1.1.117): all handler catches now surface `err.response?.data?.error`; `ActionPanel` consolidated to one `runAction` runner.
- [x] Browser-test remaining interactive flows in the dashboard — done 2026-12-08 (1.1.117): full ActionPanel journey verified live via CDP (select card → contribute full amount → finalize → jury verify ×2 → release funds → lifecycle targets), plus socket.io `PROPOSAL_UPDATED` round-trip (3 receipts). Remaining console entries: only intentional success dialogs.
- [x] Consider surfacing vote gating in the UI — DONE 2026-12-08 (1.1.118): Support/Oppose disabled + tooltip + explanatory note for unverified users. Root cause went deeper: `verifyHuman`/`verifyZKP` never set `isVerified`, so the UI verification flow could never unlock voting at all — fixed at the root (attestation grants verified status; Sybil flags still hard-block), and `useDashboard`'s hardcoded "dave/charlie/alice are verified" mock replaced with the real identity profile.
- [x] Wire Phase 9 cross-chain modules — DONE 2026-12-08 (1.1.118): `src/bridge/relayer.ts` + `src/chains/bridge.ts` had zero routes/UI/tests; now exposed via `/bridge/*` API + "Cross-Chain Bridge" dashboard panel with honest `stub: true` disclosures + 17 contract tests.
- [x] Hardening for `POST /proposals` — DONE 2026-12-08 (1.1.119): required-field validation with 400s, positive budget enforced, server-side id generation; regression tests added (caught a drifting e2e payload).
- [x] Dashboard user switcher — DONE 2026-12-08 (1.1.119): header selector swaps the acting citizen; unverified→verified journey verified live via CDP.
- [x] Persist identity profiles — DONE 2026-12-08 (1.1.120): `identity_profiles` table (JSON blob/user), write-through mutations, load-on-construct. Proven live across a daemon restart; 5 tests in `tests/identityPersistence.test.ts` incl. corrupt-blob resilience.
- [x] `verificationScore` semantics — DONE 2026-12-08 (1.1.120): score = attestation strength (Mock 25 / Endorsement 50 / External 75 / ZKP 100), upgrades only. Test-pinned.
- [ ] Consider extracting the duplicated `VALID_TRANSITIONS_UI` map in `ActionPanel.tsx` (mirrors `src/core/proposalStateMachine.ts`) — a shared `src/shared/` types-only module would remove the duplication; the state machine module itself cannot be bundled (pulls in sqlite `globalStore`).

- [x] Extract enrollBiometricIfNeeded() — DONE 2026-12-08 (1.1.145): frontend/src/utils/webauthnEnroll.ts, shared wire helpers included helper from IdentityView.handleVerifyBiometric (cc 21 after the Phase 12.0 enrollment flow).
- [x] Dashboard card for signing-key management — DONE 2026-12-08 (1.1.143): SigningKeyCard with non-extractable WebCrypto Ed25519 device keys + GET status endpoint.
- [x] Phase 12.3: attestation trust transparency + UV enforcement option — DONE 2026-12-08 (1.1.144).
- [x] Phase 12.3b: attestation cert PINNING (pin-what-you-see) + x5c transparency — DONE 2026-12-08 (1.1.146). Honest scope: pins presented certs, does NOT validate chains to a root store.
- [x] Phase 12.3c: signed packed-x5c ceremony through strict mode — DONE 2026-12-08 (1.1.147): ES256 attestation sig + cert-profile-compliant chain fixture, 4 policy scenarios green.
- [ ] Phase 12.3d (optional): real chain-to-root-store validation (path building + revocation) — enterprise tier (packed/tpm fmt verification, UV enforcement where supported, device attestation for enterprise mode).
