## [1.1.160] - 2026-12-21

### Fixed — malformed votes corrupted counters + crashed detail view (P0, found live in Edge CDP E2E QA)
- **Root cause:** `POST /proposals/:id/vote` read `votes` straight off the body. A body with no `votes` field answered 200 and wrote NaN into the counters (null over JSON), and the dashboard detail view called `.toLocaleString()` on the null — whole-app crash, blank page, no error boundary.
- **Remedy:** `castVote` (`src/core/voting.ts`) validates shape first — non-zero integer, 400 otherwise — before any store read or mutation, on the ONE shared path both the REST route and the SignedAction dispatcher execute. `App.tsx` detail view guards the four numerics with `?? 0` (the `TreasuryDashboard` precedent) so one corrupt record can never blank the app again.
- **Tests:** `tests/voteValidation.test.ts` ADDED (3 tests: missing-field 400 with counters untouched, null/0/fractional/string 400 with counters untouched, valid for/against control cases apply).

### Verified
- Suite **331/331 (55 suites)** — 328 carried + 3 new. Root + frontend `tsc` clean, `build:backend` clean, `vite build` green.
- Live scratch-daemon smoke on the fixed build: 16/16 authenticated GETs 200, safes `ledger:'local'`-only, invalid create honest 400, QA create 201 + GET read-back FOUND, vote/contribute/deposit 200 with balance read-back (51 = 50 seed + 1 QA), bare-token compare 401, socket.io Engine.IO handshake 200. Dashboard renders with QA write round-trip visible; QA detail opens with zero console errors and zero page errors; `?power=off` hides the mode toggle with zero errors. `dao.db` SHA256-verified restored byte-identical; scratch backend/frontend stopped by own PIDs; audit browser sessions closed.

## [1.1.159] - 2026-12-21

### Fixed — manual proposal creation always 400'd (P0, found live in browser audit)
- **Root cause:** `ProposalForm` kept a `specs` state and sent it as `detailedSpecs`, but no input ever called `setSpecs` — the form could never produce valid data, so every manual submit died in `POST /proposals` validation (the server's honest error toast is what exposed it).
- **Remedy:** dedicated "Detailed Specifications" textarea wired to `specs` (full-width above the footer) + `specs || abstract` backstop. Submit now creates (server-side id) and the list shows the real specs.
- **Also verified this pass:** `?power=off` boots parity with the mode toggle absent (whitelabel lock holds); space filter lists General twice (union semantics — follow-up, not a defect).

### Verified
- Suite **328/328 (54 suites)**. Root + frontend `tsc` clean, `build:backend` clean, `vite build` green.
- Live scratch-daemon smoke **ALL ROUTES OK** (14 routes + version match 1.1.159), safes body read back (Main + `local:`), `dao.db` restored clean.
- Live browser submit with a QA-AUDIT-TEST payload → created + GET read-back FOUND (title, specs body, milestone); scratch records cleaned via DB restore.

## [1.1.158] - 2026-12-20

### Fixed — root-jest ESM/CJS split (2 suites red → green)
- **Root cause:** `frontend/package.json` carries `"type": "module"`, and the root tsconfig uses `module: nodenext`, so per-file format detection emits ESM for anything under `frontend/` while root jest loads CJS — `tests/powerLock.test.ts` and `tests/proposalFilterLogic.test.ts` died with `SyntaxError: Unexpected token 'export'`. React-free placement under `frontend/src/utils/` was not enough (predicted 2026-12-16, confirmed live 2026-12-20).
- **Remedy (the `proposalTransitions.ts` precedent):** pure modules live in frontend-free `src/shared/` — new `src/shared/powerLock.ts` and `src/shared/proposalFilterLogic.ts` (single source of truth, no duplication); `frontend/src/displayMode.tsx` and `frontend/src/hooks/useProposalFilters.ts` import from the shared paths; the old `frontend/src/utils/` copies are deleted; both test files repointed to `../src/shared/`. Frontend `tsc` + `vite build` confirm the app bundles the shared modules fine (same as the transitions map).

### Added — pending parity bundle now shipped (all DONE-in-tree, verified this release)
- `useProposalFilters` hook extraction (status+label+space+debounced-search engine, Snapshot semantics) + 20-case logic tests.
- Whitelabel power-lock gate (`isPowerLocked`: `?power=off/0/locked` or `window.__LIQUIDGOV_POWER_LOCKED__`) + 12-case lock matrix; provider boots parity, toggle renders null when locked.
- Smoke §1b version match (`/health` version vs tree `VERSION.md`, the 1.1.153 P1 guard) + `/treasury/safes`, `/delegates/compare`, `/notifications` probes.
- Linked-safes custody-as-view (`buildCustodyView`: Main-first, per-chain `local:` labels, explicit empty flags, `ledger:'local'`) + `GET /treasury/safes` + `LinkedSafes` card + route-shape tests.
- Multi-space proposal merge (committees-as-spaces, union option semantics, space dropdown) + `VALID_TRANSITIONS` dedup to types-only `src/shared/proposalTransitions.ts` (server enforces, UI derives).

### Verified
- Suite **328/328 (54 suites)** — was 296/296 with 2 suites failing to compile. Root `tsc --noEmit` clean, `build:backend` clean, frontend `tsc --noEmit` clean, `vite build` green (pre-existing >500kB chunk warning unchanged).
- Live scratch-daemon smoke (fresh `dist` build, throwaway port-3137 process, `dao.db` backed up and restored byte-identical): **ALL ROUTES OK** — version match 1.1.157-tree, login, and 14/14 routes incl. `/treasury/safes` (body shape read back: `ledger:'local'`, Main Treasury first, `local:`-only addresses), `/delegates/compare`, `/notifications/smoke-user`, VRF jury-verify.
- Interactive UI checks (space dropdown pick, lock-toggle behavior, transition dropdown) remain for a browser pass — behavior behind them is pinned by the suites above.

### Environment notes (this box, 2026-12-20)
- Bash `curl` in this sandbox cannot reach loopback (000 on every route incl. `/health` while the same daemon answers PowerShell `curl.exe` and logs the 200), so the smoke gate was executed as a faithful PowerShell mirror of `scripts/smoke-routes.sh` (same 16 checks + version match); the script itself is untouched.
- `muse.search` returned empty even for strings confirmed present by direct read — treat search-scoped negatives as unreliable until a shell `grep` corroborates.

## [1.1.157] - 2026-12-09

### Added — execution calldata fold ("show details", PARITY.md §3.3 informed-consent)
- **`frontend/src/utils/executionPayload.ts`** — conservative parser: `empty` (payload absent/`{}`, says so plainly), `json` (recognized call fields — target/to/value/calldata/signature/selector — read as a transaction breakdown, then every remaining key so nothing is hidden), `raw` (non-JSON payloads shown untouched). `calldataSelector()` extracts the 4-byte function selector only from plausible hex — never guesses.
- **`frontend/src/components/ExecutionPayloadFold.tsx`** — the fold under "Show full specifications" on the proposal decision screen. Voters can now see exactly what runs if a proposal passes (the stored `executionPayload` — previously stored on every proposal but displayed nowhere). Honest note under the fold: execution is SIMULATED until chain contracts deploy; the payload is the real stored artifact.
- Empty state is truthful: "No execution payload is attached — passing it moves funds through the treasury milestone workflow only."

### Verified
- Suite **269/269 (50 suites)**. Root AND frontend `tsc --noEmit` clean. `vite build` green. (Frontend-only change — `src/` untouched.)## [1.1.156] - 2026-12-09

### Added — delegate comparison (PARITY.md — Tally's "Compare")
- **`src/core/delegation.ts`**: `compareDelegates()` — side-by-side stats per delegate on a subject: own power (subject-scoped; 0 if they delegated the subject away), delegated power, total, delegator count, reputation spread (activity proxy). `MAX_COMPARE_DELEGATES = 5` enforced server-side so the API cannot fan out unbounded work; unknown ids are reported in `missing`, never silently dropped.
- **API**: `GET /delegates/compare?ids=a,b,c&subject=dev` — auth-guarded like its `/delegators/:userId/:subject` sibling (401 bare, verified live).
- **UI**: `frontend/src/components/CompareDelegates.tsx` — subject picker + up-to-5 member chips + comparison table with per-metric hints (own power semantics spelled out: "a member who delegated that subject away shows 0"). Mounted in ParityHome between Rising Delegates and Participation (flow: rank → compare → act).
- **Smoke**: `scripts/smoke-routes.sh` probes the compare route with the authenticated flow (section 6).
- Tests: `tests/delegateCompare.test.ts` (5) — power math, liquid-democracy personal=0 semantics, missing-id honesty, server-side cap, empty-input shape.

### Verified
- Suite **269/269 (50 suites)** incl. the deferred apiHardening + delegateCompare targets (15/15). Full `tsc --noEmit` clean. `vite build` green. Live daemon: `/delegates/compare` returns real data with a token, 401 without (consistent with siblings). `smoke-routes.sh` → **ALL ROUTES OK**.

### Operational
- Killed a redundant orphan daemon on :3000 (pid 12428, misconfigured-launch era; kept the :3137 contract daemon). Smoke-vs-boot race documented: the ts-node cold start can exceed 90s on this box — wait for the listening log line before smoking.## [1.1.155] - 2026-12-09

### Added — notification persistence (bell state survives restart)
- **`src/models/Store.ts`**: `notification_state` table (JSON blob per user, same shape as `identity_profiles`) + `getNotificationState`/`saveNotificationState`/`getAllNotificationStates`, with corrupt-blob resilience (bad rows degrade to a fresh bucket, never crash the bell).
- **`src/core/notifications.ts`**: `NotificationRegistry` is now store-aware — state loads on construction, every mutation writes through (the identity_profiles pattern). The unit-test path stays pure in-memory (store arg optional). `globalNotifications` now backs onto `globalStore`.
- **Honesty copy updated**: API `persistence` field and the bell panel now state the truth — "sqlite (notification_state) — survives restart" (the 1.1.154 in-memory PoC disclosure is retired).
- Tests: `tests/notificationsPersistence.test.ts` (5) — full-restart survival (subscription + events), markSeen durability, durable opt-out, corrupt-row degradation, pure in-memory fallback.

### Verified
- Suite **264/264 (49 suites)**. Full `tsc --noEmit` clean (unfiltered). `vite build` green. Daemon restarted on the current build: `smoke-routes.sh` → **ALL ROUTES OK**.

### Tooling note (settled)
- pi-lens's deferred eslint runner cannot complete on this box (10s bound vs npx cold-start; runs "abandoned"), leaving stale prefer-const records on `tests/notifications.test.ts` that point at pre-rewrite coordinates. Authoritative checks disagree with them and each other no more: active LSP probe on the exact file = **confirmed clean**; `nowMs` and every `let` are structurally absent from the file (grep exit 1 ×2); direct eslint exit 0; jest green. Documents the stale-record class started in 1.1.153's HANDOFF entry.## [1.1.154] - 2026-12-09

### Added — notification bell + proposal subscriptions (PARITY.md §3.2)
- **`src/core/notifications.ts`** — `NotificationRegistry`: opt-in subscriptions, `proposal.created` event fan-out, seen/unseen accounting. In-memory PoC (restart semantics disclosed in the module header and in every API response) — the wire contract is the durable part.
- **API** (`src/api/server.ts`): `GET /notifications/:userId`, `POST /notifications/:userId/subscribe` (boolean-validated), `POST /notifications/:userId/seen`. Both proposal-creation paths fan out (manual `POST /proposals` AND the autonomous generator — nobody manually created those, so they matter more).
- **UI**: `frontend/src/components/NotificationBell.tsx` — header bell (GitHub mental model, beside the mode toggle) with unseen count badge, dropdown list, "Mark all seen", and the Follow toggle. Honest "in-memory PoC" note in the panel. Uses the existing `notify()` toast path.
- **Smoke**: `scripts/smoke-routes.sh` now probes `GET /notifications/smoke-user` — a stale daemon missing the routes fails loudly.
- Tests: `tests/notifications.test.ts` (5) — subscribe gating, fan-out, seen bookkeeping, per-user isolation, event ordering.

### Fixed
- `frontend/src/App.tsx`: removed the now-unused `Milestone` import (TS6133) left by the 1.1.151 annotation removal.
- `src/api/server.ts` notification routes: explicit `String(req.params.userId ?? '')` coercion (Express params are `string | string[] | undefined`; five TS2345s crashed ts-node boot). Caught by restarting the daemon before smoke — the tsc check had grep-filtered to "notifications" and masked errors living in `server.ts` (lesson: always read FULL tsc output).

### Verified
- Suite 259/259 (48 suites). `vite build` green. Full `tsc --noEmit` clean. Daemon restarted on current build: `smoke-routes.sh` → **ALL ROUTES OK** (14 routes incl. notifications).## [1.1.153] - 2026-12-09

### Fixed — P1: the daemon could not boot on any build since 1.1.146
- **`src/core/biometric.ts` imported `./attestationCbor.js`** — the one deviation from the codebase's extensionless CJS convention. ts-node's runtime `require` cannot resolve `./x.js` to `./x.ts` (tsc and ts-jest CAN, which is exactly why **254/254 tests passed while the daemon crashed on boot** with `Cannot find module './attestationCbor.js'`). The old daemon had been running a pre-1.1.146 build the whole time, so route smoke never touched the broken code until it restarted.

### Operational lessons (added to the release checklist)
1. **Smoke must validate the CURRENT build**: restart the daemon after every release, then run `smoke-routes.sh` — a stale healthy process hides boot-time breakage.
2. **Launch contract**: `node node_modules/ts-node/dist/bin.js src/api/server.ts` with `PORT=3137` (the server defaults to **3000**; smoke and the fleet target **3137**). `npx` wrappers hang in detached launches on this box — launch node directly via PowerShell `Start-Process`.
3. Both prior "daemon is down" investigations were actually launch-contract problems (missing PORT env; hung npx.cmd wrapper), not application faults.

### Verified
- Daemon booted clean on the fixed build; `smoke-routes.sh` → **ALL ROUTES OK** against :3137. Biometric/attestation suites 21/21. Full suite 254/254 (47 suites).
## [1.1.152] - 2026-12-09

### Added — proposal-page niceties: provenance, sentiment, deadline (PARITY.md §3.3)
- **Proposer line** in the proposal header ("Proposed by @id") — the research's "who proposed it", placed before the decision.
- **Sentiment rows** (For / Against totals) in the status block — the model already carried `votesFor`/`votesAgainst`; they were invisible until now.
- **Voting countdown** ("Xd Yh left", or "Ended") backed by a new `votingEndsAt?: number` on the Proposal model — set on creation with a documented **7-day default window** (overridable per proposal). Proposals without a window show "—" with an honest tooltip ("No voting window is configured"), never an invented deadline.

### Verified
- Full suite **254/254 green (47 suites)**. `vite build` green. Typecheck clean.
## [1.1.151] - 2026-12-09

### Changed — Parity layout pass 3: the proposal decision screen (PARITY.md §3.3)
Reordered to the informed-consent pattern the governance-UX research prescribes — **a member reads before they click**:
1. Title + summary first (already the case), now followed by a new **"What Changes If It Passes"** block — the effects in words (budget released per milestones, managing committee, current funding vs goal);
2. The raw **specifications moved behind a "Show full specifications" fold** (members shouldn't need to read source text to decide);
3. **Status + results first** in the side column (status badge, funding vs goal — our quorum analogue);
4. **Vote controls LAST** — ActionPanel moved below the status block.

Also removed a stale `Milestone` type annotation in App.tsx (redundant against the existing import; LSP had flagged it as a UMD-global reference).

### Verified
- Full suite **254/254 green (47 suites)**. `vite build` green. Typecheck clean.
## [1.1.150] - 2026-12-09

### Added — Parity layout pass 2: Snapshot-style proposal filters (PARITY.md §3.2)
- `ProposalList` now carries the de-facto standard browse controls from Snapshot's Space/Proposals view:
  - **Status dropdown** — "Any status" + the distinct lifecycle statuses present in the data;
  - **Label chips** — Snapshot's Labels filter as a chip row, derived from each proposal's committee subject (our closest governance meaning to per-space labels);
  - **Debounced search** — 300ms (Snapshot's exact debounce) over title + abstract;
  - all three **compose** (status AND label AND search), matching the source pattern.
- Explicit empty state with a **Clear filters** action — a blank list under active filters must never read as a bug.
- Card rendering unchanged; the proposal-page semantics pass (3) owns the detail view.

### Verified
- Full suite **254/254 green (47 suites)**. `vite build` green. Typecheck clean.
## [1.1.149] - 2026-12-09

### Added — Parity layout pass 1: Tally-pattern Home (PARITY.md §3.1)
- **`ParityHome`** component: the competitor-familiar home surface, in Tally's element order —
  1. **Three clickable stat boxes** (Treasury total, Members, Proposals) that navigate to their sections, exactly the signature Tally pattern;
  2. **Recent proposals** — 8 status-chipped rows (color-coded lifecycle badges) + "View all";
  3. **Rising delegates** — top-4 member cards by voting power (with the documented rich-get-richer caveat from the delegation research; activity-sorted alternatives tracked as a parity gap);
  4. **Participation** — the CycleTrends governance-health chart (all three competitors surface participation on Home).
- Visible in **both** modes (it is the competitor-equivalent surface); power mode keeps the ops telemetry (HealthDashboard) below it rather than replacing it.
- Honest stat labeling: the treasury figure is token-unit totals across matching pools — fiat valuation is a POWER surface (oracle-fed) and stays behind the switch.

### Verified
- Full suite **254/254 green (47 suites)**. `vite build` green. Typecheck clean.
## [1.1.148] - 2026-12-09

### Added — Parity/Power display-mode architecture (PARITY.md directive)
- **`PARITY.md`** — the competitive parity doctrine + full element inventory: every element of Tally (Cactus), Snapshot, Boardroom, Commonwealth and Aragon mapped by meaning, purpose, appearance and function to our equivalent, classified **Parity** (competitor-equivalent, shown by default) vs **Power** (beyond competition, hidden by default) vs **Gap** (to build). Includes the interface-laboratory model (element slots with switchable variants) and the whitelabel rationale.
- **`frontend/src/displayMode.tsx`** — `DisplayModeProvider` + `useDisplayMode()` + `<PowerOnly>` (renders children only in power mode; parity renders nothing — surfaces are ABSENT, not dimmed) + `ModeToggle` header switch with plain-language labels ("Parity view: what everyone else shows" ↔ "Power view: everything we've got"). Persisted in `localStorage`, defaults to **parity**.
- Power surfaces now hidden by default: VRF JuryPanel, OraclePanel, cross-chain BridgePanel, ops telemetry (HealthDashboard, TaskMonitor), and the device SigningKeyCard. Parity surfaces (proposals, voting, delegation, treasury, committees, identity) render as the default view.

### Documented (PARITY.md §7, tracked in TODO)
Parity gaps to close next: notification bell + subscriptions, compare-delegates view, linked-safes map, proposal calldata fold-down, multi-space proposal merge, whitelabel lock of the Power toggle.

### Verified
- Full suite **254/254 green (47 suites)**. `vite build` green. Typecheck clean.
## [1.1.147] - 2026-12-08

### Added — Phase 12.3c: signed packed-x5c ceremony through strict mode
- `tests/attestationX5c.test.ts`: the first fixture to drive a REAL packed attestation end-to-end — an ES256 attestation signature (by a throwaway test attestation key, distinct from the credential key, as real authenticators do) over `authenticatorData || clientDataHash`, verified by `@simplewebauthn` against the leaf certificate, with the presented chain fingerprinted and judged by our pin policy BEFORE anything is stored.
- Four policy scenarios pinned: pinned leaf → accepted with `pin-matched` + fingerprints recorded; **strict + miss → fail-closed rejection with nothing stored**; non-strict miss → accepted with `pinned-miss` disclosed; no pins → `unpinned` but the chain is still fully transparent.
- Self-contained CBOR fixture encoder (deliberately not shared with biometricReal's — one bug must not blind both suites).

### Gotchas discovered (documented in code)
- simplewebauthn validates the attestation leaf against the **WebAuthn cert profile** before signature checks: OU must be literally "Authenticator Attestation", O non-empty, C valid. A perfectly valid chain missing these is rejected outright.
- MSYS2 rewrites `-subj "/CN=..."` into a `C:/Program Files/Git/...` path — `MSYS2_ARG_CONV_EXCL="*"` is required for openssl subject args in Git Bash.

### Verified
- Full suite **254/254 green (47 suites)** — +4 tests. `vite build` green. Typecheck clean.
## [1.1.146] - 2026-12-08

### Added — Phase 12.3b: attestation certificate trust (pin-what-you-see)
- **`src/core/attestationCbor.ts`**: minimal zero-dep CBOR decoder for attestationObjects (throws loudly on truncation/indefinite lengths — a silent misparse in a trust path is worse than a 400) + the pin policy: `assessAttestation` extracts the presented x5c chain, computes SHA-256 DER fingerprints, and decides `no-attestation` / `unpinned` / `pin-matched` / `pinned-miss`.
- **Trust wiring at enrollment**: the presented chain's fingerprints and decision are persisted in the credential's `trust` metadata and stated in the enrollment disclosure. `LIQUIDGOV_ATTESTATION_CERT_PINS` (comma/space-separated SHA-256 hex) configures pins; `LIQUIDGOV_ATTESTATION_STRICT=1` makes a pinned-miss **fail closed** (rejected before anything is stored).
- **Honest scope disclosure (in code + docs)**: this is cert PINNING of what the authenticator presented — it does NOT build or validate a chain to a root CA store. A truncated chain ending at a pinned intermediate passes. Stated as exactly that, not dressed up as full PKI.
- 10 security tests (`tests/attestationCbor.test.ts`): decoder round-trips against hand-encoded bytes (independent of the fixture encoder), every pure policy branch, fingerprint accuracy, and loud failure on malformed input.

### Verified
- Full suite **250/250 green (46 suites)** — +10 tests. `vite build` green. Typecheck clean.
## [1.1.145] - 2026-12-08

### Changed — `enrollBiometricIfNeeded` extraction (cleanup debt paid)
- The Phase 12.0 enrollment ceremony moved out of `IdentityView` into `frontend/src/utils/webauthnEnroll.ts` as `enrollBiometricIfNeeded(userId, userName)` — the page shrinks by ~45 lines of ceremony code that belonged to a capability, not a view (the complexity advisory on IdentityView was pointing at exactly this).
- The module also owns the shared base64url wire helpers (`b64urlOf`/`bufOfB64url`) — one implementation instead of copy-pasted expressions, and the 12.2b React Native shell can now reuse the same wire sequence with its own ceremony bridge instead of drifting.
- Behavior identical: best-effort enrollment (never throws; failures fall through to the labeled simulated assertion path), same ceremony options, same timeout race.

### Verified
- Full suite **240/240 green (45 suites)**. `vite build` green. Typecheck clean.
## [1.1.144] - 2026-12-08

### Added — Phase 12.3: attestation trust transparency + UV enforcement option
- **Trust metadata capture**: enrollment now persists what the authenticator actually PROVED — `fmt` (none/packed/tpm), `aaguid`, `userVerified`, device type, backup state — instead of discarding it. `GET /biometric-status` returns it as `trust`, and every verification disclosure states the ACTIVE posture (fmt + UV), replacing the hardcoded "UV is not enforced" promise.
- **UV enforcement option**: `requireUV` (env `LIQUIDGOV_WEBAUTHN_REQUIRE_UV=1` or constructor arg) demands the user-VERIFICATION flag (biometric/PIN), not just user presence, on BOTH registration and assertion. Default stays the honest web posture; the choice is disclosed either way.
- Security tests (2): UV enforcement rejects a UP-only ceremony with an explained reason and leaves nothing enrolled; trust metadata reports the fixture's real posture (`fmt:'none'`, `userVerified:false`) rather than a flattering story.

### Verified
- Full suite **240/240 green (45 suites)** — +2 tests. `vite build` green. Typecheck clean.
## [1.1.143] - 2026-12-08

### Added — signing-key management UI (closes the Phase 12.2 UI gap)
- **`SigningKeyCard`** in the Identity & Power view: shows the four real states (no key / generated-here-unregistered / registered-on-this-device / registered-elsewhere), with Generate & register and a confirm-guarded **Rotate key** action. Tooltips and honest disclosure throughout.
- **Key design**: WebCrypto Ed25519 generated in the browser as a **non-extractable** CryptoKeyPair persisted in IndexedDB — the private key can sign but can never be exported or uploaded; only the raw public key reaches the server. The device-bound trade-off (no backup BY DESIGN, rotation after clearing browser data) is stated in the UI, same posture as platform authenticators.
- `GET /identity/:id/signing-key` status endpoint (mirrors /biometric-status shape) + SDK `signingKeyStatus()` + a status round-trip test.

### Fixed
- Test-order pollution in `signedActions.test.ts`: registering carol's key in the new status test broke the "unattributable" test's no-key invariant. Dedicated user (`dave`) + comment so the invariant survives future edits.

### Verified
- Full suite **238/238 green (45 suites)** — +1 test. `vite build` green. Typecheck clean.
## [1.1.142] - 2026-12-08

### Added — Phase 12.2: server-side SignedAction verification (live)
- **`POST /actions/signed`** — verifies and EXECUTES governance actions from SignedAction envelopes. Verification: structure -> contract dialect (1.x) -> freshness window (5 min, future-dated rejected too) -> **single-use nonce** (burned on acceptance, pruned after 24h) -> **Ed25519 signature** over the pinned canonical bytes. Then identity binding: the JWT session must act for `envelope.identityId` — the signature proves WHO authorized, the JWT proves who is online.
- **`POST /identity/:id/signing-key`** — register/rotate an identity's raw 32-byte Ed25519 action-signing key (distinct from the WebAuthn DEVICE key: losing a phone must not burn the identity key).
- `src/core/signedActions.ts` (verifier + injectable key store), `src/sdk/nodeSigner.ts` (Node-side Ed25519 helpers; kept OUT of the main SDK so React Native can still bundle it).
- **`src/core/voting.ts`** — `castVote()` extracted as the ONE vote-execution path shared by the REST route and the signed dispatcher (the two entry points cannot drift).
- **11-test security battery** (`tests/signedActions.test.ts`): forgery, post-signing tamper, wrong-key, replay, expiry, future-dating, dialect confusion, cross-session identity mismatch, unattributable action, malformed payloads — each test names the attack it proves stopped; the happy path asserts the tally MOVED (execution, not just verification).

### Fixed (caught by that battery)
- **Canonical bytes included the signature field** — the signer signed the pre-signature envelope while the server canonicalized the full one, so EVERY signature failed (the forgery tests masked it: they expected failures). `canonicalActionBytes` now strips `signature` exactly as its doc promised.
- **Deep-sort rewrite had dropped the key `.sort()`** — cross-client byte-stability silently broken; caught by the canonical-bytes stability test. Regression comment left at the line.
- **Identity checks compared `req.user?.id`** but `TokenPayload` carries `userId` — every identity-bound endpoint 403'd all callers.
- SDK `ApiError` messages now surface the SignedAction ack's `reason` (rejections previously fell back to a bare "HTTP 400").
- Reason-matching tests now use `expect.stringContaining` (jest `toMatchObject` is exact-string — explanatory failure sentences are intentional).

### Verified
- Full suite **237/237 green (45 suites)** — +11 tests, +1 suite. Typecheck clean throughout.

### Known limits (tracked)
- In-memory key registry + nonce set (PoC persistence boundary, disclosed in the module — restart drops keys, cannot silently widen trust).
- UI for signing-key management (register/rotate) is exposed via SDK only this cycle — dashboard card queued in TODO per the UI-representation rule.
## [1.1.141] - 2026-12-08

### Added — Phase 12.1: shared signing contract + reference client SDK
- **`src/contracts/signing.ts`** — versioned wire contract (`MOBILE_SIGNING_CONTRACT_VERSION = '1.0'`) shared by server, web PWA, and future native clients: biometric challenge/registration/assertion/status shapes, the named `RegistrationCeremonyJSON` (W3C subset), and the forward **`SignedAction` envelope** with pinned canonicalization (sorted-key JSON of everything but `signature`) so web and native signers can't produce divergent signing bytes.
- **`src/sdk/mobileSigningClient.ts`** — framework-agnostic reference SDK: `MobileSigningClient` (login, biometric enroll/verify/status, vote, delegate, revokeDelegation, endorse, `buildSignedAction`) with an injectable fetch-like transport for React Native. Owns the ceremony helpers (`b64urlOf`/`bufOfB64url`/`assertionFromCredential`/`registrationFromCredential`) that were previously copy-pasted in the UI — the native app now ports the SDK, not our JSX. `submitSignedAction` is honestly **501** until Phase 12.2 (no silent drop).
- **`tests/mobileSigningSdk.test.ts`** — 10 tests: SDK against the REAL express app over real HTTP (ephemeral port), including the simulated-ceremony round-trip (challenge binding exercised for real), the exact 403 error surface for unverified voters, delegate/endorse wiring, canonical-bytes byte-stability across key order, and the 501 honesty check.

### Fixed
- SDK action methods initially mirrored the *forward envelope* field names instead of the server's actual wire shapes (`{userId, votes, subject}` / `{userId, delegateId, subject}`) — caught by reading the handlers before shipping; a client built on wrong field names would fail at first use.

### Verified
- Full suite **226/226 green (44 suites)** — +10 tests, +1 suite. Typecheck clean throughout (exactOptionalPropertyTypes fetch adapter documented at the boundary instead of cast away).

### Known limits (tracked)
- `SignedAction` submission server-side is Phase 12.2; envelopes can be built and canonical bytes are pinned today.
- `IdentityView.handleVerifyBiometric` still carries the enroll helper inline (cc 21) — extraction queued in TODO.
## [1.1.140] - 2026-12-08

### Added — Phase 12.0: REAL WebAuthn signature verification
- **The one gap the Phase 10 disclosure named is closed: forged signatures are now rejected.** New registration ceremony (`POST /identity/:id/biometric-register` + `GET .../biometric-challenge?mode=create|get`) stores the authenticator's COSE public key; assertions on enrolled credentials are then verified **cryptographically** via `@simplewebauthn/server` (`signatureVerified: true, verificationPath: 'webauthn'`). Anti-cloning: authenticator signature counters must advance monotonically.
- **9 new tests (`tests/biometricReal.test.ts`) with hand-built WebAuthn wire bytes** — real P-256 keypairs, real DER ES256 signatures over `authenticatorData || sha256(clientDataJSON)`, minimal RFC-8949 CBOR encoder (no test-only deps). Covers: registration, real assertion verification, **forged signature rejected**, post-signing authData tamper rejected, stolen-credential-id-with-own-key rejected, counter rollback rejected, create/get mode binding, registration replay rejection.
- `GET /identity/:id/biometric-status` — UI hint for enroll-vs-sign.

### Fixed
- **The real-device UI path sent `signature: 'device-signature'`** — a placeholder that only ever worked because the server simulated signature checks. It now passes the authenticator's actual signature (`cred.response.signature`). An enrolled credential would (correctly) reject the placeholder.
- Frontend ceremony code: shared `b64urlOf`/`bufOfB64url` helpers replace 4 copy-pasted inline conversions.

### Changed
- The honest-disclosure model is now per-path: `verificationPath: 'webauthn'` (real crypto, disclosure says exactly what is and isn't covered) vs `'simulated'` (unenrolled demo credentials — every response still labels it). The demo UX is preserved; nothing silently claims security it doesn't have.
- `BiometricVerifier.verify()` is async (real crypto) and takes an injectable `CredentialStore` (in-memory default, matching the challenge map's documented PoC persistence boundary).
- Posture (documented in the module): user PRESENCE enforced, user VERIFICATION (UV) not required — matching most web deployments. simplewebauthn's default `requireUserVerification: true` initially rejected our UP-only fixtures; the verifier now states the posture explicitly.

### Verified
- Full suite **216/216 green (43 suites)** — 42→43 suites, +9 tests. `vite build` green. Typecheck clean (including the exact-optional-property typing of `credential.transports` and simplewebauthn v13's `authenticator`→`credential` option rename — both caught by tsc, not at runtime).

### Known limits (disclosed, tracked)
- Attestation trust is `fmt:'none'` (standard web posture); UV not enforced (see posture above). Enrollment UI exercises real `navigator.credentials.create` on real devices; headless environments fall back to the labeled simulated path.
- `handleVerifyBiometric` grew to cc 21 with the enrollment flow — extract an `enrollBiometricIfNeeded()` helper (TODO).
## [1.1.139] - 2026-12-08

### Fixed
- **The interactive-sweep page wedge is FIXED.** Root cause: the remaining `window.alert()` calls — including *success-path* ones (`IdentityView` biometric success, `ActionPanel` funding/release refusals) — block the page JS thread whenever they fire; in headless automation nobody clicks OK, so the page wedged permanently. (Dialogs were already auto-dismissed by the CDP tool; `alert()` is a dialog too, but one that fires on *success* made the wedge deterministic.)
- **All 21 remaining `alert()` calls replaced by a non-blocking toast system**: new `frontend/src/utils/notify.ts` (module emitter, `kind:'auto'` classifies error-vs-success from message text) + `frontend/src/components/ToastHost.tsx` (bottom-right stack, 8s auto-dismiss, manual dismiss, capped at 5). Mounted once in `App.tsx`. **The frontend now contains zero `window.alert()` and zero `window.confirm()` calls** — no blocking dialogs of any kind remain.

### Verified (live, headless CDP on a self-owned target)
- Full interactive sweep completed **end-to-end for the first time ever**: Refresh feeds, Generate, Provision, New Sync Task, Route value, Connect (simulated), Sync (simulated) — all clicked OK, toasts rendered in place of the old freezes, and the page thread stayed live through the final sentinel. `vite build` green.

### Tooling hardening
- Codemod lesson: `\balert\(` also matches `alert(` inside comments — two comments were briefly mangled and repaired. Comment text mentioning a banned API should name it `window.alert()`.

### Known finding (unchanged)
- Fresh headless Edge profiles on this managed machine auto-sign-in and session-restore user tabs; audit steps now always verify the port owner (Win32_Process CommandLine marker) and interact only with self-created `/json/new` targets.
## [1.1.138] - 2026-12-08

### Changed
- **Blocking `window.confirm()` dialogs replaced with inline two-step confirmation** via new shared `frontend/src/components/ConfirmActionButton.tsx` (arm -> "Confirm? / Cancel", 6s auto-disarm, tooltips, full keyboard access, className passthrough so each site keeps its look):
  - `HealthDashboard.tsx` "End Current Cycle" (was: `confirm()` gating reputation decay).
  - `IdentityView.tsx` "Revoke" delegation (was: `confirm()` per row).
  - The two handlers' failure-path `alert()`s replaced with inline error banners (`transitionError` / `revokeError`) — alerts block the JS thread exactly like confirms do.
- **Why this matters**: the blocking confirms froze our headless CDP audit sweeps mid-run **twice** (nobody to click OK in headless). They are also dated UX. The dashboard now has **zero `window.confirm()` calls**.

### Verified
- `vite build` green. Behavioral proof from the live sweep: the "End Current Cycle" click step **completed** in the instrumented page (previously it froze at exactly that click every time), and the armed/cancel markup (`data-armed`/`data-cancel`) is queryable — the sweep's failure moved downstream to a *pre-existing* action-button interaction (see Known Issues).
- Remaining `alert()` calls (19, all failure-path) logged as a follow-up sweep in TODO.

### Known Issues (narrowed, pre-existing)
- One of the Autonomous/Treasury action buttons ("Generate" / "Provision" / "Route value" family) still wedges the page thread in the interactive sweep — now isolated to those buttons (dialogs ruled out). Repro script kept in the session notes; tracked in TODO.

### Audit-tooling findings (documented)
- A fresh headless Edge profile on this managed machine **auto-signs-in and session-restores** the user's synced tabs (including side panels) — audit instances must filter targets by URL before interacting, and never touch restored/side-panel targets. All verification ran on a self-created target only.
## [1.1.137] - 2026-12-08

### Fixed
- **The recurring jest open-handle hang on isolated ZKP runs is FIXED at the root.** Reproduced cleanly (`npx jest tests/zkp.test.ts` → "Jest did not exit one second after..."), then diagnosed with an `afterAll` probe printing `process.getActiveResourcesInfo()`: the handle is **`MessagePort ×32`** — ffjavascript's bn128 **worker-thread pool** — not undici as previously assumed (a fetch leave-behind `TCPSocketWrap` is real in other runs, so that belt stays too). snarkjs caches the curve at `globalThis.curve_bn128`; `curve.terminate()` joins the pool. Isolated and full runs now exit cleanly with **no `--forceExit` needed anywhere**.
- `jest.config.js` `globalTeardown` also destroys the undici global dispatcher (keep-alive TCP from artifact fetches) — defence-in-depth for the second handle class, evidenced earlier via `TCPSocketWrap` in `getActiveResourcesInfo()`.

### Changed
- `tests/zkp.test.ts` gains an `afterAll` diagnostic+cleanup that logs live resources and tears down both handle classes. If a future hang survives it, the log names the culprit directly — no more `--detectOpenHandles` hangs.
- Discipline notes: `globalTeardown` runs in jest's MAIN process, so it cannot see worker-context handles — per-file `afterAll` is the correct place for worker-side teardown. Suspect #1 (undici) was wrong; the resource-printout evidence redirected the fix to the worker pool.

### Verified
- Full suite **207/207 green** (42 suites), isolated `tests/zkp.test.ts` exits cleanly (no open-handle message), dashboard daemon :3137 smoke **ALL ROUTES OK**.
## [1.1.136] - 2026-12-08

### Added
- **Headless dashboard audit completed** (self-launched Edge, port 9223): all 8 major views (Dashboard, Create Proposal, System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge) click through **clean** — zero console errors, zero uncaught exceptions, zero failed API calls captured via instrumented XHR (the dashboard speaks axios/XHR, not fetch — a fetch-only hook audits nothing here).

### Fixed
- **`scripts/cdp-eval.mjs` hard-coded port 9222** — unattachable whenever the standing user instance is absent (the known operational gap). Now `CDP_PORT`-configurable; audits self-launch headless Edge on 9223 and attach there.
- **cdp-eval hung forever on blocking `window.confirm` dialogs** (caught live twice): headless Edge has no human to click OK, so the page's JS thread blocks and every eval queues behind it. The tool now enables the Page domain and auto-dismisses `javascriptDialogOpening` (dialog text still logged to stderr for the audit record).
- **`rotateLogIfOversized` moved from `scripts/tray.ts` to `src/utils/logRotation.ts`** — the tests→scripts import kept tripping module resolution in tooling (recurring phantom TS2307) even though the project tsc was clean. The CLI now consumes the tested helper; `tests/logRotation.test.ts` imports from `src/`. The recurring blocker is gone at the root.

### Known finding (documented, not a regression)
- Dashboard action buttons that confirm destructive demo actions use blocking dialog semantics — fine for humans, but they stall headless automation mid-sweep. Recorded in TODO as a future `confirm()` → inline-confirmation refactor candidate.

### Verified
- Full suite **207/207 green** (42 suites), including the rewired rotation tests (4/4).
## [1.1.135] - 2026-12-08

### Added
- **Real on-chain price feeds** (Phase 10 backlog item shipped): `src/core/onchainFeeds.ts` — `ChainlinkFeed` (AggregatorV3 `latestRoundData`) + `UniswapV3TwapFeed` (`observe()`-based 10-min TWAP on the USDC/WETH 0.05% pool). Hand-rolled ABI encode/decode, zero new runtime deps; both feeds fail soft (absent from the median, never invented) and ride the existing `async`/`refreshAsync` bulk path. Default RPC `ethereum-rpc.publicnode.com`, overridable via `LIQUIDGOV_ETH_RPC_URL`.
- **Self-verifying ABI selectors** (`tests/onchainFeeds.test.ts`, 6 tests): the selector constants are pinned against `js-sha3` keccak256 of the exact signatures (js-sha3 added as a dev-only dep). **The test earned its keep immediately** — it caught `observe(uint32[])` hardcoded as `0x883bacfd` when the real selector is `0x883bdbfd`; the typo would have made the TWAP feed fail soft on every tick, indistinguishable from a rate-limited RPC. A wrong ABI word index (reading the array LENGTH as a tick cumulative) was caught while writing the fixtures and is now pinned too.
- **4 simulator-anchoring tests** (`tests/oracleAnchoring.test.ts`).

### Fixed
- **Simulator distortion made the demo median lie** (caught live): 3 demo simulators anchored to the legacy fixed table (~3000) OUTNUMBERED 3 real feeds (~1433) and pulled the aggregate to 2211 — a price no source reported. Fix: `simulated` feed marker (symmetric with the `async` marker), a per-pair real-source anchor updated each tick, and a **two-phase refresh** (real feeds → anchor update → sims) so tick 1 is already truthful. Cold-start/failure behavior documented: legacy table only when no real anchor exists; a dead RPC keeps the last anchor instead of snapping back to the fantasy table.
- Cloudflare-eth answers datacenter clients with `-32603 Internal error` (caught live — the feeds silently dropped out, which the fault model handled correctly but left no on-chain data). Default RPC switched to `ethereum-rpc.publicnode.com`, which returns real bytes.

### Verified live
- `/oracle/rates`: ETH/USD **1432.14** over 6 feeds (`chainlink`, `coingecko`, `uniswap-v3-twap`, 3 anchored sims); chainlink/TWAP/CoinGecko agree within 0.1% on independent paths. BTC/USD carries chainlink. Full suite **207/207 green** (42 suites).
## [1.1.134] - 2026-12-08

### Changed
- **Core runtime modules converted to structured JSON logging** (Phase 11 pass 4, second tranche — 33 call sites across 10 files): `governanceCycle`, `crowdfunding`, `identity`, `storage`, `triage`, `network`, `proposalStateMachine`, `security`, `tasks`, `bridge/relayer`, `chains/bridge`. Every line carries structured fields (`userId`, `proposalId`, `chainId`, `cid`, …) alongside the human message. **Bracket literals preserved verbatim in `msg`** (`[SUNSET]`, `[SECURITY]`, `[GOVERNANCE]`, `[MOCK IPFS]`, `[TriageAgent]`, `[NetworkManager]`, `[AUTONOMOUS EXECUTION]`, `[PAYLOAD]`, `[ACTION]`, `[EXECUTION AUDIT]`, `[SecurityEngine]`, `[Relayer]`, `[MultiChainBridge]`) — audit tooling greps daemon.log for them.
- **Deliberate exceptions** (documented in code/handoff): `src/core/zkp-worker.ts` stays on `console` — it is a browser Worker stub where `process.stdout` does not exist and console is the correct channel; `src/cli/simulate.ts` stays on `console` — its output IS the CLI UX.
- Severity elevation noted: the triage emergency fast-track line moved `info` → `warn` (an anomaly detector firing is warning-worthy). All other levels preserved 1:1 (`console.log→info`, `warn→warn`, `error→error`).

### Fixed
- **Bind-check window had zero margin** (caught live AGAIN: healthy daemon, "no verdict after 20s" — the loaded machine reached `listening at` at ~t+17s and the last read just missed it). Poll extended 20s → 45s (happy path ends at first verdict, so no cost) with a diagnostics-aware no-verdict message. Verified live: `✓ OK: Server bound and listening.`
- **`const os = require('os')` lazy require in `tray.ts`** hoisted to a proper top-level import (esm-no-require finding).
- Stray bare `console.log()` in `crowdfunding.ts` (blank-line debug residue) → meaningful debug line.

### Verified
- Build clean, **197/197 tests green** (40 suites), smoke-routes 13/13, structured access lines with `requestId`/`route`/`status`/`durationMs` confirmed live in daemon.log.
## [1.1.133] - 2026-12-08

### Added
- **Structured JSON logging** (Phase 11 pass 4, `src/api/logger.ts`): hand-rolled, zero-dep JSON-lines logger — `ts`/`level`/`component`/`msg` + fields, `LOG_LEVEL` filtering, child loggers with pinned `requestId`. One structured access line per request rides the telemetry finish hook (same closure as the metrics counters, so log fields and /metrics tallies cannot drift).
- **Credential redaction at the logging chokepoint**: key-name redaction (`token`/`secret`/`password`/`authorization`/`cookie`/`apikey`) plus JWT-shaped value detection even under innocent keys, depth-capped tree walk, and a never-throw guarantee (cyclic fields fall back to a minimal line — logging must not crash the daemon). 7 tests in `tests/logger.test.ts` (redaction, depth cap, level filtering, cyclic safety). Full suite **197/197 green** (40 suites).
- All 13 `console.*` call sites in `server.ts` converted to structured logs. **Load-bearing literals preserved**: `listening at`, `[FATAL]`, `[shutdown]`, `[oracle]`, `[zkp]`, `[Seed]` stay verbatim in `msg` — the tray bind check and runbook greps depend on them (verified live after conversion).

### Fixed
- **Bind-check race in `tray.ts` `startDaemon`** (caught live: "no verdict after 20s" on a perfectly healthy daemon): `logStart` was captured AFTER the spawn, and the compiled daemon logs `listening at` within ~180ms — the parent's pidfile write landed the window start after the listening line, so the poll only saw later lines. `logStart` now captures BEFORE the spawn (race-proof: every child byte lands at >= offset).
- **Metrics-map sort** without a comparator (stringified-tuple ordering) — now explicit `localeCompare` on the route key.
- **`new Array(n)` sparse-array footgun** in the histogram buckets — typed literal instead, which surfaced three `noUncheckedIndexedAccess` sites (all now `?? 0` guarded).
## [1.1.132] - 2026-12-08

### Added
- **`GET /metrics`** (Phase 11 pass 3, `src/api/telemetry.ts`): Prometheus text exposition (v0.0.4) — uptime gauge, in-flight gauge, request totals by status class, 5xx error counter, per-route counters (matched-route labels only — no raw-URL cardinality explosion), and a cumulative-bucket latency histogram. Hand-rolled with zero new deps (prom-client deferred until the surface actually grows). Unauthenticated like `/health` (scrapers can't present Bearer tokens); payload deliberately low-sensitivity.
- **Request IDs**: every response carries `x-request-id` — minted per request, or ADOPTED from a caller-supplied header (validity-checked: hostile/injected ids rejected) so cross-service traces line up. Mounted before all routes so error paths are covered too.
- **7 tests** in `tests/telemetry.test.ts`: id minting/adoption/injection-rejection, status-class + route tallies, unmatched-route bucketing, cumulative histogram semantics, uptime gauge. Full suite **190/190 green** (39 suites).

### Fixed
- **helm/liquidgov chart was unbootable under the Phase 11 guards** (real deploy bug): the Deployment had NO env block, so `NODE_ENV=production` pods would crash-loop on the `[FATAL]` JWT/CORS guards. The chart now carries the env contract: `JWT_SECRET`/`JWT_REFRESH_SECRET` via `secretKeyRef` (never values.yaml — release metadata must not hold signing keys), `LIQUIDGOV_CORS_ORIGINS` as an overridable value (empty value fails the guard loudly), plus `NODE_ENV`/`PORT`. values.yaml documents the `kubectl create secret` recipe.

## [1.1.131] - 2026-12-08

### Added
- **Bounded log growth** (`DaemonController.rotateLogIfOversized` in scripts/tray.ts): `daemon.log` is append-mode and had grown unbounded since v1.1.101. Rotates at daemon boot past 5MB (`daemon.log.1` keeps one generation; rotation is best-effort — a locked file never blocks a start). 4 tests in `tests/logRotation.test.ts` (missing/under-limit/stale-generation/error paths).
- **Dockerfile `HEALTHCHECK`** probing `/health` — the staging compose had one; the image now carries it for every runtime.

### Fixed
- **Docker build/layout divergence** (real deploy bug): the Dockerfile ran `npx tsc` (`tsconfig.json` has NO rootDir) producing `dist/src/api/server.js`, while every local path (tray, smoke, release) uses `tsconfig.build.json` → `dist/api/server.js`. The image now runs `npm run build:backend` — the SAME verified build and entry path.
- **`docker-compose.yml` missing the enforced production env** (Phase 11 guards made the container unbootable as written): now wires `JWT_SECRET`/`JWT_REFRESH_SECRET`/`LIQUIDGOV_CORS_ORIGINS` as required variables so compose fails LOUD at config time, plus `restart: unless-stopped` and a healthcheck. `npm ci` replaces `npm install` for reproducible image builds.
- DEPLOY.md Docker section: required env, image notes, rotation behavior.

## [1.1.130] - 2026-12-08

### Added
- **Production startup guards** (`src/utils/auth.ts`, `src/api/server.ts`): the server now REFUSES to boot with `NODE_ENV=production` when `JWT_SECRET`/`JWT_REFRESH_SECRET` are missing or still the public dev fallbacks (every token would be forgeable — the old 'MUST be set' comment had no enforcement), or when `LIQUIDGOV_CORS_ORIGINS` is unset (dev defaults allowlist localhost ports). Fail loud, not silently insecure; dev/test unchanged.
- **Graceful shutdown** (`gracefulShutdown` in server.ts): SIGTERM/SIGINT stop the oracle scheduler, drain the HTTP server, and exit 0 with `[shutdown]` log lines (5s force-exit backstop).
- **`POST /admin/shutdown`** — loopback-only + Bearer-authed graceful stop route; the cross-platform drain path where POSIX signals don't exist.
- **Tray graceful stop** (`scripts/tray.ts`): `stopDaemon` drains via `/admin/shutdown` first and hard-kills only as fallback. **Verified live:** `Drained and exited cleanly` → `[shutdown] Clean exit.`
- **`tests/productionHardening.test.ts`** (7 tests): production refusals for JWT/CORS guards (each independently reachable), dev fallback preserved, shutdown handler contract. Full suite **179/179 green**.
- DEPLOY.md: 'Production Startup Requirements (ENFORCED)' section.

### Fixed
- Three live-debugged Windows traps in the drain path, each caught and documented in code: (1) `execSync` `$(...)` is NOT expanded by cmd.exe (sent a literal token); (2) cmd.exe `\"` does not escape quotes (login JSON corrupted); (3) `/auth/login` 404s for unknown users ('User not found' — 'tray-admin' was synthetic). Solution: `execFileSync` (exact argv, no shell) + login as the seeded admin user.

## [1.1.129] - 2026-12-08
### Fixed — daemon lifecycle: the orphan mystery solved (root cause found)
- **`.daemon.pid` was git-tracked** (listed in `.gitignore`, but ignore rules don't untrack). Every release step `git checkout -- .daemon.pid` restored a STALE pid → `stopDaemon` targeted a dead PID ("not currently active") → the real daemon kept the port → `start` died with `[FATAL] EADDRINUSE`. This was behind the THREE orphan incidents of 2026-12-08. Now untracked (`git rm --cached`) — it is runtime process state, not documentation.
- **`restartDaemon` only ever STOPPED**: it scheduled `startDaemon` in a `setTimeout`, but the tray CLI exits before timers fire — the exact trap `startDaemon`'s own bind-check comments warn about. Now synchronous (`Atomics.wait` between stop and start). Live-verified: terminate → relaunch → `✓ OK: Server bound and listening`.
- **Self-healing port reclaim** (`reclaimPortIfOurs`): before spawning, if the target port is held, the tray identifies the owner via the CIM command-line probe and KILLS it only when it is our own `dist/api/server.js`/`src/api/server.ts` process — foreign port owners are reported and left untouched. Live-verified: pidfile deleted + orphan holding the port → `start` reclaimed and rebound automatically.

### Changed
- `ROADMAP.md` Phase 10 checklist synced to reality: four shipped items (cross-chain treasury routing, ZKP pipeline optimization, external oracle, PWA deployment) now carry their version references. Only the native mobile app remains (far-horizon Tier 3).

## [1.1.128] - 2026-12-08
### Added — Phase 10 complete: ZKP pipeline optimization (last Phase 10 item)
- **`ZKPManager.warmUp()`** + server boot call: the first prove/verify in a fresh process downloads the Semaphore artifacts (~15s cold, measured vs ~0.5s warm). The cost now lands at BOOT (fire-and-forget, never blocks or fails startup) instead of on the first user's ZKP verification. Live-verified: `[zkp] Artifacts warmed in 1511ms` in the daemon log.
- **Membership-fingerprint group cache** in `zkp-worker.ts`: the "optimized" worker rebuilt the Merkle tree O(n) on EVERY proof; identical membership now reuses the built Group (bounded cache, eviction on overflow) and ANY membership change rebuilds — a stale tree would mint invalid proofs. String commitments coerce to BigInt at the tree boundary (garbage members fail cleanly instead of corrupting the tree).
- **`tests/zkpOptimization.test.ts`** (4 tests): cache-hit without rebuild, changed-membership rebuild, cached-group proofs still verify (real Semaphore roundtrips on tiny groups), warmUp's non-fatal contract.

### Fixed
- **Test bug caught while writing the cache tests**: fake membership strings ('111111111111') don't include the prover's commitment, so `generateProof` correctly rejected them — tests now derive real commitments from real identities. The worker's string→BigInt coercion gap was found by the same failure.

### Known issue (documented)
- Running `npx jest tests/zkp.test.ts` in ISOLATION leaves jest hanging on open handles (Semaphore artifact-fetch sockets); the full suite exits normally. Use `--forceExit` for isolated ZKP runs (in the runbook). Root cause is external (snarkjs/undici keep-alive); a config-level fix is on TODO.

## [1.1.127] - 2026-12-08
### Added — Phase 10: mobile/biometric verification (WebAuthn-style)
- **`src/core/biometric.ts`** — `BiometricVerifier`: real security-ceremony logic — challenge issuance with 2-min TTL, **single-use replay protection**, challenge binding (the attestation must echo the exact issued challenge), ceremony-type binding (`webauthn.get`), strict structural validation. What is NOT real (the authenticator signature check) is disclosed in every response (`signatureVerified: false` + disclosure text). New issues supersede old challenges; challenges are user-bound.
- **API**: `GET /identity/:id/biometric-challenge` (disclosure travels with the challenge), `POST /identity/:id/verify-biometric` (400 carries the EXACT rejection reason; success grants `'Biometric'` attestation). The method ladder now ranks Mock 0 / Endorsement 1 / External 2 / **Biometric 3** / ZKP 4 (score 90).
- **UI**: the "Link Biometric Key" placeholder is replaced by a real ceremony — feature-detected `navigator.credentials.get` with a labeled simulated fallback that still echoes the REAL challenge (so server-side checks are genuinely exercised). CDP-verified end-to-end: success alert shows the server disclosure verbatim.
- **`tests/biometric.test.ts`** (9 tests): happy path + disclosure honesty, replay rejection, expiry, mismatch, cross-issue invalidation, user binding, wrong ceremony type, malformed payloads (fail without consuming the challenge), no-challenge case.

### Fixed — hung WebAuthn ceremony (P1 UI defect)
- `navigator.credentials.get` PENDS indefinitely in headless browsers (and can on real devices) — found live when the button stuck on "Verifying…" with no escape. Now: platform-authenticator feature detection first (`isUserVerifyingPlatformAuthenticatorAvailable`) plus a 12s `Promise.race` timeout; either way the user gets a labeled result instead of a dead button.

## [1.1.126] - 2026-12-08
### Added — Phase 10: cross-chain treasury routing (real logic)
- **`src/chains/ledger.ts`** — `ChainLedger`: an explicit LOCAL cross-chain ledger (per-chain, per-token balances) replacing `/bridge/sync-treasury`'s hardcoded `0`. Real invariants enforced + tested: `route()` CONSERVES total value (never mints/burns), no negative balances, every mutation validated (unknown chain / non-positive / NaN / Infinity rejected with exact reasons). Demo ledger seeded alongside the demo users.
- **API**: `GET /bridge/treasury` (per-chain breakdown + aggregates + oracle USD equivalents with staleness + sources), `POST /bridge/route` (validated routing; 400 with the exact ledger reason), `/bridge/sync-treasury` now returns the real aggregate labeled `ledger: 'local'`.
- **`TreasuryRouting` card** in the Cross-Chain Bridge panel: chain×token balance table with aggregate row (USD tooltips incl. oracle sources + stale badge), and a route form (from/to/token/amount) with exact error surfacing. Verified live end-to-end via CDP: "Routed 0.5 ETH (local ledger): 10 → 8453 · source now 3.7, dest now 0.5".
- **`tests/ledger.test.ts`** (7 tests): conservation across routes and multi-hop chains, insufficient-balance rejection without partial application, validation edges, breakdown shape. Plus 1 new bridge API test (case-insensitive aggregation).

### Changed
- `POST /bridge/sync-treasury` no longer reports `stub: true` / `aggregatedBalance: 0` — it reports the real ledger aggregate with the `ledger: 'local'` honesty label (this is a local model, not an on-chain read). The bridge test pinned the old contract and was updated to pin the new one.

## [1.1.125] - 2026-12-08
### Added — real price feeds (CoinGecko) behind the `OracleFeed` interface
- **`src/core/feeds.ts`**: `HttpOracleFeed` — real prices from CoinGecko's public API, injectable fetch, per-request timeout, strict shape validation. Failure contract identical to every feed: throw → dropped from the median, never a fabricated price.
- **Bulk `fetchPrices`** (one request per tick instead of one per pair): discovered live that per-pair bursts hit CoinGecko's rate limit and 4/5 pairs silently lost the real source. Now one request covers all pairs; pairs the API omits are simply absent (honest, not an error).
- `RateReport.sources` lists contributing feeds; the panel tooltip shows them.
- 12 new tests (`tests/feeds.test.ts`): pair→id mapping, every failure mode, bulk-vs-single preference, wholesale bulk-failure survival, `addFeed` runtime registration.

### Fixed — daemon crash from a floating promise (P1)
- **`PriceOracle.refresh()` called async feeds and discarded their promises with a bare `continue`** — an unawaited `HTTP 429` rejection became an `unhandledRejection` and Node KILLED the daemon (found in `daemon.log`, the second unexplained daemon death). Two-layer fix: feeds can be marked `async` (sync path skips them without invoking — no wasted rate-limit budget either), and unmarked promise-returning feeds get `point.catch()` attached. Regression tests cover both paths.
- **`POST /oracle/refresh` used the sync path** and therefore silently refreshed only simulators after the fix above — now uses `refreshAsync` so the manual button pulls real data (live-verified: `coingecko` on all 5 pairs).
- **Dashboard 502 on every API call**: the running Vite proxied `/api` to the default `:3000` (a foreign process) instead of `LIQUIDGOV_API_URL=http://localhost:3137`. Restarted with the correct target; proxy chain live-verified end-to-end.

## [1.1.124] - 2026-12-08
### Added — oracle production-ization: automatic feed refresh
- **`OracleScheduler`** (`src/core/oracle.ts`): refreshes the majors (ETH/BTC/DAI/USDC/UNI per USD) every 5 minutes — started at server boot. Data can no longer go silently stale just because nobody clicked "Refresh". Timers are injected (deterministic tests, no sleeps); `stop()` is idempotent. Status records `lastRefresh`/`lastRefreshCount`/`ageMs` honestly (null = never ran).
- **`GET /oracle/status`**: pipeline health distinct from the data — stale rates + dead scheduler = operational problem; stale rates + live scheduler = feed problem. The panel surfaces it: "Auto-refresh every 5 min — last ran 46s ago" (verified live).
- **`tests/oracleScheduler.test.ts`** (5 tests): refresh-on-start (no stale window at boot), tick cadence, idempotent stop, honest never-ran status, multi-pair ticks.

### Fixed
- `OracleScheduler.status()` initially omitted `lastRefreshCount` — caught as a hard type error by the lens gate before it could ship.

## [1.1.123] - 2026-12-08
### Added — Phase 10: external oracle integration (real-world data feeds)
- **`src/core/oracle.ts`** replaces the era of the hardcoded `ExchangeRateOracle` rate table for live pricing: pluggable `OracleFeed` sources aggregated by **MEDIAN** (one compromised feed cannot move the price), confidence = feed agreement, and explicit **staleness flagging** (15 min default). Failing feeds are dropped without breaking the aggregate; all feeds failing means NO rate (never invents one). Simulated feeds stand in for Chainlink/Uniswap behind the same interface. Deliberately does NOT delegate `ExchangeRateOracle.getRate` — the simulators reference the legacy table and delegating would make feeds circularly self-referential.
- **API**: `GET /oracle/rates` (all reports), `GET /oracle/rates/:pair` (404 with guidance when never refreshed), `POST /oracle/refresh` (pull feeds; returns what changed).
- **`OraclePanel`** in the Treasury section: per-pair cards with median rate, feed count, agreement %, age, and an amber stale warning — users can see when a price is trustworthy. Wired through the shared authenticated API client.
- **`tests/oracle.test.ts`** (8 tests): median outlier resistance, unanimous confidence, failing-feed survival, staleness thresholds, honest empty states, simulator sanity.

### Fixed
- The daemon died between sessions (ECONNREFUSED) — `scripts/smoke-routes.sh` caught it on the first call of the cycle (its first real-world catch). Restarted via the tray, whose new bind check reported `✓ OK` live.

## [1.1.122] - 2026-12-08
### Added — Phase 10: PWA deployment polish
- **`PwaStatus` header widget**: captures `beforeinstallprompt` and offers "Install app" from the header (hidden in standalone display mode and after install), plus a dismissible fixed overlay banner on network loss ("You are offline — data may be stale…") driven by `online`/`offline` events. Verified live via CDP with the headless-audit recipe: offline event → banner appears with correct copy; online event → banner clears.
- **`scripts/smoke-routes.sh`**: verifies the daemon ROUTES, not just `/health` — one representative endpoint per surface (auth, proposals, committees, users, treasury, governance, security, identity, bridge, tasks, summary, VRF jury). 13/13 PASS against the live daemon. Run after every daemon restart.

### Fixed — tray start could look successful while the server died
- `DaemonController.startDaemon` reported "Started successfully" at spawn time; if the port was held by an orphan the server printed `[FATAL] EADDRINUSE` and exited while the tray still claimed success (two stale-daemon incidents on 2026-12-08). It now inspects the log delta and reports the truth: `✓ OK: Server bound and listening.` or `✗ START FAILED: [FATAL] …`. Verified live on both branches (busy port vs free port).
- Two implementation lessons baked into the code comments: the check must be SYNCHRONOUS (the CLI exits before `setTimeout` fires — first attempt silently never ran), and a single fixed wait is not enough (the server's ZKP import graph boots slower than 4.5s under load) — it now polls up to 20s and stops at the first verdict.

## [1.1.121] - 2026-12-08
### Added — Phase 10: Automated Jury Selection via VRF (first Phase 10 item shipped)
- **`src/core/vrf.ts`**: verifiable jury selection replacing the old `[...pool].sort(() => 0.5 - Math.random())` draw in `crowdfunding.ts` — biased, unverifiable, un-reproducible (nobody could audit a jury after the fact). The new scheme scores each candidate with `HMAC-SHA256(seed, candidateId)` and takes the top-N: deterministic, publicly verifiable (the seed + scores are a recomputable transcript), and unbiasable-in-hindsight via commit-style seed recording. Production swap (Chainlink VRF / on-chain RANDAO) is localized to `generateJurySeed`/`selectJury`.
- **API**: `POST /proposals/:id/milestones/:mid/select-jury` (draw from the verified-citizen pool or the proposal's committee) and `GET /proposals/:id/milestones/:mid/jury-verify` (public audit: recompute from the recorded seed and confirm the jury matches). The draw persists `assignedJury` + `jurySelectionSeed` on the milestone.
- **UI**: `JuryPanel` on every milestone row — juror chips, "Draw jury (VRF)" and "Verify draw" buttons, PASS/FAIL result line, tooltips explaining the verifiable draw. Verified live end-to-end via CDP in a headless audit browser: draw → "Drawn: charlie, bob, alice" → verify → "VERIFIED — the recorded seed reproduces this exact jury."
- New `tests/vrf.test.ts` (9 tests): determinism, seed-difference sanity, size clamping, duplicate safety, empty pool, faithful-transcript acceptance, tampered jury / tampered scores / malformed proof all fail closed, total-order rank fidelity.

### Fixed
- **Stale daemon masked the new routes**: an orphaned daemon from a previous session held :3137 while the tray reported a successful start (the documented spawn-vs-bind race — the fresh spawn died on EADDRINUSE). Identified via `Get-NetTCPConnection` process provenance, killed exactly that PID, restarted. Runbook now says verify the ROUTE, not just `/health`, after a restart.
- pi-lens blocking sweep on `src/api/server.ts`: 15 unused `req` params renamed `_req` (TS6133), `Record<string, any>` → `Record<string, unknown>` (no-unsafe-dictionary-any). Build was already green (project tsconfig doesn't enable these checks); now clean under the stricter lint config too.

## [1.1.120] - 2026-12-08
### Fixed — identity profiles now survive restarts
- **`IdentityManager.profiles` was a bare in-memory Map** while store users persisted in sqlite: a daemon restart silently reset every citizen to unverified (observed live in the 1.1.119 session — alice showed "Unverified" after a daemon cycle; her vote gate re-locked despite a completed attestation). Profiles now persist to a new `identity_profiles` table (JSON blob per user) with write-through on every mutation and load-on-construct. Proven live: verified charlie via ZKP → full daemon restart → profile intact (`isVerified: true, score: 100`). New `tests/identityPersistence.test.ts` (5 tests) covers restart survival, Sybil-flag persistence, endorsement persistence, and corrupt-blob resilience (treated as missing, never a crash).

### Fixed — `verificationScore` semantics were inconsistent
- `verifyHuman` left the score at 0 while `verifyManually` set 100 — identical verified users showed different scores for no reason. The score now reflects attestation strength and only upgrades: **Mock 25, Endorsement 50, External 75, ZKP 100**. Pinned in tests.

### Changed
- `Store.getIdentityProfile`/`saveIdentityProfile`/`getAllIdentityProfiles` added (JSON-blob persistence layer).
- Empty `catch {}` in the treasury migration given the explanatory-comment form used by the sibling migrations (lint policy).

## [1.1.119] - 2026-12-08
### Added
- **Dashboard user switcher** (header): the dashboard ran as hardcoded `useDashboard('alice')`, making the unverified→verified journey only testable via curl. The new selector swaps the entire dashboard context (identity, voting rights, delegations, transactions) for any citizen; verified live end-to-end via CDP (bob → gate disabled + tooltip → PoH verify → gate opens).

### Fixed
- **`POST /proposals` accepted garbage**: any body passed and a missing `id` silently created an unaddressable proposal (a test got 201 with `id: undefined`). Now validates required string fields (`title`, `abstract`, `detailedSpecs`, `proposerId`, `committeeId`), requires a positive `totalTargetBudget`, and generates a server-side id when omitted. The dashboard `ProposalForm` already sends the full contract, so nothing in the UI changed.
- `tests/docker.e2e.test.ts` was posting without `detailedSpecs` — exactly the contract drift the new validation exists to surface; payload corrected (was: passing against a lax contract).
- Dead pre-consolidation leftovers removed from `App.tsx` (unused `Users`/`Shield`/`Activity` icons, unused `setActiveTab`).

### Known gap (documented)
- Identity profiles are in-memory only (`IdentityManager.profiles` Map) while store users persist in sqlite — a daemon restart silently resets everyone to unverified (observed live: alice showed Unverified after the 1.1.119 daemon cycle). Persistence for identity profiles is the top candidate for the next pass.

## [1.1.118] - 2026-12-08
### Added — Phase 9 cross-chain modules finally wired end-to-end
- **`src/bridge/relayer.ts` + `src/chains/bridge.ts` had zero routes, zero UI, zero tests** — an entire ROADMAP phase was invisible. New `src/api/routes/bridge.ts` (`/bridge/status`, `/connect`, `/sync-reputation`, `/relay-delegation`, `/sync-treasury`, `/execute-payload`, `/verify-identity`, `/bridge-delegation`) with field validation (400), honest refusals where the stubs would silently no-op (404 unknown delegator/proposal, 409 relayer rejection), and a `stub: true` disclosure flag on every simulated result so mock output can't be mistaken for real cross-chain activity.
- New `BridgePanel` dashboard section ("Cross-Chain Bridge", sidebar + single-page nav): connect chain, sync remote reputation, relay cross-chain delegation (the one action with a real local effect — labeled as such), sync treasury pool, broadcast execution payload. Every field carries a tooltip; simulated actions say so on the button.
- New `tests/bridge.test.ts` (17 tests) pinning the contract incl. the relay-delegation side effect landing in the store.

### Fixed — the verification flow was a dead end (root-caused via live CDP audit)
- **`verifyHuman`/`verifyZKP` never set `isVerified`** — only `verifyManually` and `endorse` did. Since the vote gate checks `isVerified`, users who verified through the UI's PoH/ZKP flow could NEVER vote (403 forever). A completed attestation now grants verified-citizen status; `isVerified()` still hard-blocks Sybil-flagged users. Pinned in `apiHardening.test.ts`.
- **`verifyManually` silently no-oped for profile-less users** (no auto-create) — which is exactly how the demo seed failed to make alice votable. Now auto-creates like `verifyHuman`/`flagSybil`.
- **`useDashboard` hardcoded `isVerified` for dave/charlie/alice** ("Mock verification check") while the server disagreed — the identity badge literally lied ("Alice VERIFIED" while her votes 403'd). Now the dashboard reads the real identity profile.
- Vote gate in `ActionPanel`: unverified users get disabled Support/Oppose buttons with a tooltip + explanatory note instead of a guaranteed 403; verified users vote normally. Both states verified live via CDP.

### Fixed — infrastructure (found while verifying)
- **Stale Vite dev server poisons browser tabs**: a Vite instance left running from a previous session held dead keep-alive sockets after its backend died; new browser POSTs through it hung forever (GETs limped through at 3-6s). Curl was fine, so the app looked broken while it wasn't. Runbook note: if page POSTs hang but curl works, restart BOTH the backend AND the Vite dev server, and open a fresh tab (a tab that rode out the outage can keep poisoned network state).
- `POST /proposals` schema in tests corrected to the real contract (`abstract`/`detailedSpecs`/`proposerId`/`totalTargetBudget` — the generic field names silently created an id-less proposal).

## [1.1.117] - 2026-12-08
### Fixed (found by the ActionPanel CDP audit + tray lifecycle run)
- **socket.io live updates never connected in the real dev/deploy path**: the Vite proxy only matched `/api`, while the dashboard's `io()` targets `/socket.io/` on the page origin — requests hit Vite's SPA fallback and returned **index.html** instead of the Engine.IO handshake (direct API handshake worked, proxied one was HTML). Added a `/socket.io` proxy rule with `ws: true`; verified live end-to-end — the dashboard received 3 `PROPOSAL_UPDATED` receipts during the funded-flow audit.
- **Finalize Voting was a silent no-op below the funding threshold**: `finalizeFunding` returns `success:false` at HTTP 200 and `ActionPanel.handleFinalize` ignored the response. The button now reports "Funding not yet finalized: raised X of Y target…" when refused.
- **Tray `status` reported a dead daemon as RUNNING**: `process.kill(pid, 0)` passes for recycled/exited PIDs on Windows. `DaemonController` now verifies PID identity via the process command line (PowerShell CIM first — **WMIC is removed from current Windows 11 builds**, which is also why the first probe version wrongly reported a live daemon as stale; wmic kept as fallback for older Windows, `'unknown'` falls back to trusting kill(0)). Verified live both directions: dead-daemon → STOPPED, live daemon on :3137 → RUNNING → quit → STOPPED with port released.
- **Server bind failures now exit cleanly**: `EADDRINUSE` prints `[FATAL] Port N is already in use. Set PORT=<free port> and restart.` instead of an unhandled stack that left the tray looking alive while dead.
- `ActionPanel` consolidated to one `runAction` runner (six near-identical try/catch/finally blocks → one error-surfacing path); `ProposalForm` submit failure now surfaces the server's rejection reason.

### Changed
- Merged two new `dependabot/npm_and_yarn` branches (lockfile-only bumps; auto-resolved, install + build verified after).
- `scripts/audit-steps2.json` / `audit-steps3.json`: ActionPanel journey steps (select card → contribute → finalize → jury ×2 → release → lifecycle) with socket round-trip verification. Full funded journey passes: 0 exceptions, 0 network failures, sole console entry is the success dialog.

## [1.1.116] - 2026-12-07
### Fixed (found by the live Edge CDP dashboard audit)
- **`IdentityView` delegator chips were blank + fired React's missing-key warning**: `GET /delegators/:userId/:subject` returns `{ userId, voiceCredits }` entries (`calculateEffectivePower` in `src/core/delegation.ts`), but the UI typed/rendered them as `User` (`key={d.id}`, `{d.name}` → `undefined`). Now keyed by `userId`, labeled by `userId`, tooltip shows voice credits. Verified live: chip "bob" renders; console clean across two consecutive CDP passes.
- **Three governance routes were unreachable through the real dev/deploy path**: `/api/governance/security-metrics`, `/api/governance/identity-analytics`, `/api/governance/auto-generate-proposal` are registered with the `/api` prefix, but the Vite proxy strips the client's `/api` baseURL before forwarding — so the newly wired dashboard panels would 404 (supertest masked this by hitting express directly). All three handlers are now registered at **both** paths (historical kept for direct consumers; bare path pinned by `tests/apiHardening.test.ts`).
- **Vite proxy target no longer hardcoded**: `frontend/vite.config.ts` honors `LIQUIDGOV_API_URL` (default `http://localhost:3000`). On shared workstations port 3000 is often taken by other projects — observed live on 2026-12-07 (Omnifeed owns :3000, :3005 also taken).
- Error-obscuring catches in `IdentityView` (ZKP verify, endorse, revoke, join, delegate) now surface the server's error text like the rest of the handlers.

### Added
- **CDP QA tooling** (`scripts/cdp-eval.mjs`, `scripts/cdp-audit.mjs`, `scripts/audit-steps.json`): Edge :9222 page-eval helper and an audit driver that attaches Runtime/Log/Network/Page listeners, drives the dashboard through its sections/tools with `[QA-AUDIT-TEST]` inputs, captures console errors, uncaught exceptions, failed requests, and app `alert()` dialogs (auto-dismissed so they can't stall the renderer). First full sweep: **0 console errors, 0 exceptions, 0 network failures** across load, auto-generate, auto-provision, 4 section navigations, treasury intake, and form controls. Known gotcha documented in the driver: Edge "sleeping tabs" stop answering CDP — `GET /json/activate/<id>` wakes them.

## [1.1.115] - 2026-12-07
### Fixed (found by the live smoke test + lint audit against the running server)
- **`POST /identity/:id/verify-human` was a silent no-op twice over**: for users without an identity profile it returned an empty `200` body (`res.json(undefined)` — `verifyHuman` skipped missing profiles where `verifyZKP` auto-creates them), and unknown attestation methods resolved to an `undefined` priority and were silently ignored. `verifyHuman` now auto-creates the profile, and the route returns `400 Unknown PoH method …` for anything outside `Mock|Endorsement|External|ZKP`. The dashboard's Web-of-Trust button now sends `Endorsement` (the server's method name).
- **CORS wildcard removed**: express used default-allow and the socket.io server allowed `origin: '*'` — with Bearer-token auth (not cookie-gated) that is a real cross-site request surface. Both now share a single allowlist (`http://localhost:5173|4173|3000` defaults, `LIQUIDGOV_CORS_ORIGINS` comma-separated override). Requests without an `Origin` header (curl/supertest/server-to-server) pass through; verified live: disallowed origins get no `Access-Control-Allow-Origin` header, allowed origins are echoed.

### Added
- `tests/apiHardening.test.ts` (6 tests): verify-human contract (profile auto-create, 400 on unknown method, documented methods accepted) + CORS allowlist behavior. Plus a `verifyHuman` auto-create regression in `tests/identity.test.ts`. Suite count 27 → 28 (86 → 93 tests), all green.

## [1.1.114] - 2026-12-07
### Added
- **Full backend→UI wiring pass** (13 previously unreachable endpoints, per the "every feature must be surfaced" standard):
  - Proposal **Lifecycle Transition** control in `ActionPanel`: legal-target dropdown mirroring `VALID_TRANSITIONS` (server-side state machine stays the enforcement point) driving `POST /proposals/:id/transition`.
  - **Release Funds** button per milestone in the Jury Verification section (`POST /proposals/:id/release-milestone`) — milestones could be jury-verified before, but funds were never releasable from the UI.
  - **Verify via Web-of-Trust** button in `IdentityView` (`POST /identity/:id/verify-human`) as the non-ZKP attestation path.
  - **Autonomous Governance Tools** panel in `HealthDashboard`: topic-driven proposal generation (`POST /api/governance/auto-generate-proposal`) and committee auto-provisioning with activity threshold (`POST /committees/auto-provision`).
  - **Graph Security Metrics** block in Security & Trust (`GET /api/governance/security-metrics`, `GET /api/governance/identity-analytics`): sybil clusters, graph resistance, delegation-subject coverage, verified-human/flagged-sybil counts.
  - **Cycle History** panel (`GET /governance/cycles`) and network summary stats (`GET /summary`) in `HealthDashboard`.
  - Treasury **Matching Pools / Intake / Allocate** column (`GET /treasury/pools`, `POST /treasury/intake`, `POST /treasury/allocate`) in `TreasuryDashboard`, with tooltips.

### Fixed
- `CycleTrends` fetched trends via raw axios against hardcoded `http://localhost:3000`; now uses the shared API client (JWT interceptor + `/api` proxy-safe).
- Empty catch block in `IdentityView`'s delegator fetch silently swallowed failures; now logs per subject and degrades gracefully.
- `tests/zkp.test.ts` timeout: the full Semaphore groth16 roundtrip legitimately exceeds Jest's 5s default (artifact download + proof gen, observed 8-40s under load); per-test budget raised to 120s. `jest.config.js` global `testTimeout` raised to 30s to kill load-induced flakes on this multi-agent workstation.
- **Green baseline restored**: stale `node_modules` held `@semaphore-protocol/proof@3.15.2` against the lockfile's v4.14.5 (build broke with TS2554 at `zkp.ts:43`); clean `npm install` + `npm rebuild better-sqlite3` (npm 11's allowScripts gate blocks its install script by default). Backend build clean, Jest 27/27 suites (86/86), frontend `npm run build` passes.

### Changed
- Merged `dependabot/npm_and_yarn` group branch (frontend axios 1.20.0, vite 8.3.8, follow-redirects 1.16.3, nanoid 3.3.20, and 6 transitive bumps); all other local/remote feature branches verified fully merged, remaining ones fast-forwarded to `main`.
- Per the Executive Protocol directive: `dao.db`, `.hypernexus/`, and `.pi/tasks/` are now **tracked** (memory/session/database state is no longer gitignored).

## [1.1.113] - 2026-11-17
### Added
- **Dashboard section navigation + guidance**: sidebar now jumps to the single-page sections (Overview, Treasury, Identity & Power, Proposals, Committees, Autonomous Tasks) with descriptive tooltips; Committees and Autonomous Tasks headings gained explainer tooltips (including the warning that task Execute runs git sync/merge/push). Treasury deposit form gained an optional **Subject pool** field wiring Voluntary Tax Routing (subject pools from 1.1.109) into the UI.
- **Treasury router mounted**: `src/api/routes/treasury.ts` (`/treasury/pools|intake|allocate`) is now mounted on the same `TreasuryManager` instance as the inline routes, verified by a shared-state test. The never-mounted duplicate governance router was archived to `src/api/routes/archive/governance.ts`.

### Fixed
- `phase10` E2E determinism: the test now pins milestone jury quorum when force-assigning the jury (random shuffle in `finalizeFunding` made the release threshold vary), removing the parallel-run flake source.
- `DEPLOY.md` corrected: real runbook (build, tray daemon, seed, watchdog flag), real endpoint list (no `/auth/refresh`), and the Terraform section marked aspirational. `VISION.md`/`IDEAS.md` gained dated real-vs-aspirational addenda.

## [1.1.112] - 2026-11-17
### Added
- **Missing dashboard API endpoints**: `GET /proposals/suggested/:userId`, `GET /treasury/balance` (list shape), `GET /treasury/transactions?userId=`, `GET /delegators/:userId/:subject`, `DELETE /delegate/:userId/:subject`, `POST /committees/:id/join`, `POST /users/:id/welcome`. Their absence 404'd the dashboard's single `Promise.all`, emptying the UI. Pinned by new `tests/dashboardApi.test.ts` (4 tests). Deposits now record optional `userId`/`subject` attribution and can fund subject pools.
- **First-run demo seed**: a fresh API server seeds alice/bob/charlie/dave + General-Committee when the store is empty (disable: `LIQUIDGOV_NO_SEED=true`); previously the hardcoded dashboard user did not exist.
- **System tray / daemon controller restored**: `scripts/tray.ts` (deleted in c9718df by the commit that claimed to add it) now starts the real API server (compiled `dist/` preferred), at BelowNormal priority, with `start|stop|quit|restart|status|logs|menu`; menu Quit now stops the servers. Note: it is a CLI controller, not an OS tray-icon app.
- `tsconfig.build.json`: `build:backend` now emits only `src/` to `dist/`; previously plain `tsc` compiled tests into the build and failed on test-only types.

### Fixed
- `HealthDashboard` cycle transition called `/api/governance/transition-cycle` (double `/api` → 404); now `/governance/transition-cycle`.
- **Watchdog gated**: the Autonomous Watchdog ran the full Executive Protocol (commit + push) automatically on every API-server start — it pushed v1.1.111 (d1ad540) unprompted during this session's testing. Now opt-in via `LIQUIDGOV_ENABLE_WATCHDOG=true`. Manual task execution from the dashboard still runs the protocol as an explicit action.
- `scripts/build.sh`/`build.bat` no longer swallow backend build failures.
- Archived orphaned `SystemGovernance.tsx` to `frontend/src/components/archive/` (superseded by the consolidated single-page dashboard).

## [1.1.111] - 2026-11-17
### Added
- Automated protocol sync and branch reconciliation. (Generated by the Executive Protocol watchdog running on API-server start; see 1.1.112 watchdog gating. Also committed the restored `scripts/tray.ts` and the `tsconfig.build.json` build script reference.)

## [1.1.110] - 2026-11-17
### Fixed
- **Executive Protocol merge engine (Windows)**: `git merge-base --is-ancestor ... || echo "no"` always reported "already merged" under `cmd.exe` (echo keeps the quotes), so forward merges never ran and both protocol integration suites failed. Replaced all `|| echo`/`|| true` shell idioms in `src/core/repository.ts` and `src/core/protocol/merger.ts` with portable exit-code probes (`tryRun`), and added `--allow-unrelated-histories` to reverse merges. Both suites now pass.
- **FAST_TRACKED wired up**: `EMERGENCY → FAST_TRACKED → FUNDED|REJECTED` per `docs/production-v1.md` §4 (bypasses QV, weighted-jury resolution), pinned by a new test in `tests/emergencyState.test.ts`. Previously the status was declared but unreachable.

## [1.1.109] - 2026-11-17
### Added
- **Subject-specific treasury pools**: `TreasuryManager` now supports subject-scoped matching pools (`getPoolBalance`/`setMatchingPool`/`deposit` with optional `subject`) and `reallocate()` to move funds between them, implementing the Voluntary Tax Routing / committee-sunset behavior that `governanceCycle` and `REALLOCATE_FUNDS` proposals already called. Covered by a new test in `tests/treasury.test.ts`.

### Fixed
- `POST /proposals/:id/vote` compared an `EffectivePower` object to a number; now compares `power.total` (object return was introduced in 1.1.4).
- `ProposalStatus` state machine now includes the declared-but-unreachable `FAST_TRACKED` status (EMERGENCY-like exits), restoring exhaustive `Record<ProposalStatus, ...>` typing.
- `AutonomousProposalGenerator` no longer trips `noUncheckedIndexedAccess` on `subjects[0]`.
- Repaired the red baseline: `npx tsc --noEmit` is clean for `src/` and Jest went from 8/29 suites passing to 26/29 (82/85 tests). Remaining failures are pre-existing (see HANDOFF.md).

## [1.0.11] - 2026-06-07
### Added
- Automated Protocol Sync and Branch Reconciliation.

## [1.0.10] - 2026-06-07
## [1.0.10] - 2026-06-07
### Added
- Automated Protocol Sync and Branch Reconciliation.

## [1.0.7] - 2026-06-07
## [1.0.7] - 2026-06-07
### Added
- Automated Protocol Sync and Branch Reconciliation.

## [1.0.6] - 2026-06-07
## [1.0.6] - 2026-06-07
### Added
- Automated Protocol Sync and Branch Reconciliation.

## [1.0.5] - 2026-06-07
## [1.0.5] - 2026-06-07
### Added
- Automated Protocol Sync and Branch Reconciliation.

## [1.0.4] - 2026-06-07
## [1.0.4] - 2026-06-07
### Added
- Automated Protocol Sync and Branch Reconciliation.

# Changelog

## [1.1.4] - 2026-06-16
### Added
- **Credit-Backed Liquid Delegation**: Delegates now spend voice credits from their delegators' pools when casting votes, ensuring true proportional representation.
- **Democratic Override**: Implemented logic to detect and prioritize personal votes over a delegate's prior actions on the same proposal.
- **System Governance Dashboard**: Consolidated Health, Autonomous Tasks, and Security Audit into a unified "Minimalist" UX panel.
- **Proportional Power Calculation**: Updated `calculateEffectivePower` to return a detailed breakdown of personal vs. delegated voting power.

### Changed
- Refactored voting API to support proportional credit consumption from delegation pools.
- Enhanced navigation with a simplified "System Governance" view to reduce cognitive load.

## [1.1.3] - 2026-06-15
### Added
- **Voluntary Tax Routing**: Citizens can now route contributions to subject-specific matching pools.
- **Meritocratic Voice Credits**: Awarding bonus credits based on subject reputation.
- **Emergency Fast-track**: Critical proposals bypass standard sponsorship delays.
- **Expert-Weighted Juries**: Experts (Rep >= 10) have double weight in milestone verification.
- **Security: Delegation Depth Analysis**: Detecting and flagging Sybil puppet networks (depth > 3).

...
