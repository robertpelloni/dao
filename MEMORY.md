# MEMORY - Ongoing Insights & Observations

## Version 0.1.0-0.3.0: The Foundation
- **Quadratic Voting:** The math is simple but powerful ($C = V^2$). Verified that it works as a pure function.
- **Liquid Delegation:** Circularity is the biggest technical challenge. The current solution returns the originator as the terminal node if a cycle is detected, which effectively halts transitive power flow into the loop.
- **State Machine:** Deterministic transitions are key. The proposal lifecycle is strictly enforced.

## Version 0.4.0: Persistence & AI
- **SQLite Transition:** Moving from in-memory Maps to `better-sqlite3` was essential. Note: Always `JSON.stringify` nested objects (milestones, reputation) for storage in SQLite TEXT fields.
- **AI Scoring:** Using heuristics (budget/milestone ratio) works as a great placeholder for a real LLM-based analysis. It provides immediate value for proposal ranking.

## Version 0.5.0-0.6.0: The Frontend
- **Tech Stack:** React + Vite + Tailwind CSS provides the best "Insanely Great" development speed and UX results.
- **UI Design:** High-contrast slate/blue theme feels authoritative yet modern.
- **Component Pattern:** Using a centralized `useDashboard` hook simplifies state management across multiple tabs.
- **Vite Proxy:** Configured proxy to handle CORS issues between frontend (5173) and backend (3000).

## Version 0.8.0-0.8.1: The Protocol & Refinement
- **Executive Protocol:** The `RepositoryManager` now handles autonomous branch management and submodule synchronization, moving the project towards continuous autopilot.
- **JWT Authentication:** Replacing PoC header-based auth with a standard JWT foundation to improve security and prepare for real user sessions.
- **Identity Analytics:** Added subject-based power breakdown to provide citizens with granular insight into where their liquid power originates.

## Version 0.7.0: The Oracle & Real-time Sync
- **Milestone Oracle:** Funds are now locked until a jury quorum (majority by default) verifies the work. This addresses the "Oracle Problem" by requiring multi-party consensus.
- **WebSocket Integration:** Using `socket.io` to trigger silent frontend refreshes. This ensures all users see the latest vote counts and funding status without manual refreshes.
- **Merge Logic:** Handled a complex unrelated-history merge to consolidate the feature branch into `main`.

## Design Preferences & Lessons
- **Comments:** Ensure every non-trivial function has a docblock explaining *why* it exists, not just what it does.
- **Handoffs:** Keep `HANDOFF.md` strictly updated. The "next agent" needs a clear starting point.
- **Docker:** Build dependencies for `better-sqlite3` (python, make, g++) must be explicitly included in the slim Node images.

## Unresolved Methods / Experiments
- **Transitive Voting:** Experimented with deducting credits from delegators when a delegate votes. Decided to defer to Phase 4 for a more robust accounting system. Currently, the delegate's personal credits are used but checked against their *Total Effective Power*.

## Version 0.9.9: The AI & Privacy Milestone
- **AI Triage Agent:** Keyword-based committee matching and title-based redundancy detection provides immediate "Cognitive Meritocracy" assistance to users.
- **Semaphore ZKP:** Integration of Semaphore for identity verification allows for Sybil-resistant, privacy-preserving governance.
- **Protocol Integrity:** The RepositoryManager is the heart of the system; ensuring its methods (syncRoadmap, executeBuild, etc.) are robustly implemented is critical for long-term autonomous execution.

## Version 1.0.0: The Autonomous Core
- **Treasury Hardening:** Moving from simple crowdfunding to Quadratic Funding (QF) ensures that small donors have a massive collective impact, fulfilling the democratic vision.
- **Jury Dynamics:** Random assignment of jury duties from the pool of verified humans prevents collusion and distributes responsibility.
- **Reputation as Currency:** Reputation is now earned, not just mock-initialized. This creates a circular economy of expertise where successful delivery leads to more governance influence.
- **Code as Law:** The autonomous execution simulation (executeAutonomousPayload) is the precursor to real smart-contract triggers.
- **Monorepo Audit:** Conducted a deep audit of the repository for nested Git submodules. Confirmed a 100% native monorepo structure. This architecture was chosen to simplify the Autonomous Protocol's merge and sync logic.

## Version 1.1.109-1.1.112: Baseline Repair & Dashboard Wiring (2026-11-17)
- **Windows shell idioms are a bug class here:** `cmd.exe` keeps quotes in `echo "no"` and has no `true` builtin, so every `|| echo "no"` / `|| true` probe in the Executive Protocol silently lied on Windows (forward merges never ran for months while logs said "already merged"). Probes whose exit code is the answer must use try/catch, never string compares against shell echo.
- **The watchdog was armed:** API-server startup ran the full commit+push protocol against the real repo (it pushed v1.1.111 unprompted). It is now opt-in (`LIQUIDGOV_ENABLE_WATCHDOG=true`). Dashboard task Execute still runs the protocol explicitly — by design, but treat it as armed.
- **Frontend↔backend contract drift is the recurring failure mode:** the dashboard's single `Promise.all` meant 4 missing endpoints emptied the whole UI, and a fresh server had no `alice` user at all. `tests/dashboardApi.test.ts` now pins the dashboard contract; add endpoints there first when adding UI calls.
- **`build:backend` must stay src-only** (`tsconfig.build.json`): plain `tsc` over the repo compiles tests into `dist/` and fails on test-only types.
- **Subject pools live beside token pools** in `TreasuryManager` (`${token}::${subject}` keys); token-only callers and tests are untouched. Committee sunset and `REALLOCATE_FUNDS` depend on them.

## Version 1.1.114: Green Baseline + Full UI Wiring (2026-12-07)
- **Stale `node_modules` is the hidden build-breaker:** `@semaphore-protocol/proof@3.15.2` sat in `node_modules` while the lockfile resolved v4.14.5 (TS2554 at `zkp.ts:43` — v3 `verifyProof` takes a treeDepth arg, v4 doesn't). When the backend build breaks on a signature nobody touched, diff `node_modules` versions against the lockfile before touching code.
- **npm 11 `allowScripts` gate:** `better-sqlite3`'s `node-gyp rebuild` is blocked on install; `npm rebuild better-sqlite3` is now a required step of the runbook after every clean install.
- **The frontend may not import `src/core/*` modules that touch `globalStore`** (they drag better-sqlite3 into the browser bundle). `ActionPanel` used to carry a mirrored `VALID_TRANSITIONS_UI` map; since 2026-12-15 the map lives in types-only `src/shared/proposalTransitions.ts` (sqlite-free, imported by both the server and `ActionPanel` as `VALID_TRANSITIONS_UI`). The server remains the enforcement point.
- **Jest on this workstation must budget for load:** multiple agents run concurrently, so real-crypto suites (zkp groth16 roundtrip 8-40s) flake at Jest's 5s default. Global `testTimeout: 30000` + 120s for the zkp roundtrip; assertions remain unmocked.
- **13 backend endpoints had no UI at all** (lifecycle transitions, milestone release, PoH verify-human, auto-generate-proposal, auto-provision, security-metrics, identity-analytics, cycles, /summary, treasury pools/intake/allocate). The recurring failure mode from 1.1.112 (contract drift) had a second shape: endpoints that exist but are unreachable. `CycleTrends` also hardcoded `http://localhost:3000` — raw axios outside `api/client.ts` is now a review red flag.

## 2026-12-13: Watchdog final state (corrects the 1.1.109-1.1.112 note above)
- **Autonomous Watchdog is ARCHIVED, not opt-in:** the 1.1.112-era entry says the watchdog "is now opt-in (`LIQUIDGOV_ENABLE_WATCHDOG=true`)". The tree has moved on — `src/api/server.ts:1303-1304` states it was archived to `archive/protocol-bot/` on 2026-11-19 and "starting this server must never mutate git" (`archive/protocol-bot/` exists in-tree). `ENABLE_WATCHDOG` has zero matches in `src/`, `scripts/`, and root `*.json` (verified 2026-12-13 by search). Do not set the env var expecting a watchdog; dashboard task Execute runs the protocol explicitly by design.
- **Companion checks, no drift:** `CycleTrends.tsx:4-7,24` now uses the shared `api` client — the `localhost:3000` hardcode in the 1.1.114 entry is fixed history, and the raw-axios red flag stands. `vite.config.ts:41,53` proxy defaults to `localhost:3000` but the runbook override is `LIQUIDGOV_API_URL=http://localhost:3137`; the 0.5.0-era "(5173) and backend (3000)" prose is era-accurate history, not drift.

## Version 1.0.53-1.0.96: The Voluntary State
- **Fiscal Autonomy:** Targeted Voluntary Taxation ensures that citizens decide exactly where their capital goes. This is implemented via subject-specific matching pools in the treasury.
- **Economic Power:** Stake-based reputation ($10 USD = 1 Rep) ensures that those who support the system have a material voice in its governance.
- **Resilient Response:** Emergency Proposals bypass standard delays to address critical infrastructure or safety needs instantly.
- **Expert Verification:** Milestone juries prioritize subject-matter experts and implement a weighted quorum (Expert votes count 2x), ensuring fund release is governed by knowledge.
- **Accountability:** Reputation slashing for disputed milestones provides a strong check against proposer failure or fraud.
- **Mobile PWA:** Transitioning to a PWA with tactile UI ensures the "Voluntary State" is accessible on any device, critical for wide citizen engagement.
- **System Hardening:** Resolved recursive TypeScript pathing issues in Docker and ensured full cross-platform script parity across Unix and Windows.
- **Autonomous Metadata:** Refined APEP to generate clean, actionable TODO lists directly from codebase scanning.
- **Minimal State:** Implemented Committee Sunsetting to automatically reallocate capital from inactive domains back to the General pool.

## Version 1.1.160: The Vote-Shape Guard (2026-12-21)
- **A wrong field name can be a data-corruption primitive:** the vote route read `votes` off the body with no check, so a body carrying `vote`/`credits` instead answered 200 and stored NaN (null over JSON). Validate the SHAPE of numeric inputs before any state check, on the shared execution path — one guard then covers every entry point (REST + SignedAction dispatcher).
- **One null counter blanked the whole app:** the detail view called `.toLocaleString()` on nullable numerics with no error boundary. `?? 0` at render sites (the `TreasuryDashboard` precedent) keeps a single corrupt record from taking down the surface; the server guard keeps new corruption from being written.
- **Probing discipline:** the malformed QA payload that exposed this was my own wrong-shape body — the server's honest 400 on the invalid-create path is the model; every other write path should fail that loudly.

## Version 1.1.158: The Module-Format Fix (2026-12-20)
- **Nearest package.json decides ESM vs CJS under `module: nodenext`:** `frontend/package.json` carries `"type": "module"`, so anything under `frontend/` compiles to ESM while root jest loads CJS (`SyntaxError: Unexpected token 'export'`, 2 suites red). React-free placement is not enough — the fix is frontend-free placement: pure shared modules live in `src/shared/` (the `proposalTransitions.ts` precedent), frontend imports from there, tests import from there.
- **Bash curl can lie in a sandbox:** all-000 smoke (even `/health`) while the same daemon answers PowerShell `curl.exe` and logs the 200. Mirror the script's checks with working tooling rather than "fixing" the app; leave the script untouched.
- **Scratch-daemon smoke discipline:** free-port check → `dao.db` backup → direct-node boot → version-match poll → checks with body read-back → kill own process → restore DB → `git status` proves the restore. Never restart the user's persistent daemon from an ephemeral session.
