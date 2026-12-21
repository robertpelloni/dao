# ROADMAP

"Complete" below means **PoC-complete**: implemented and tested locally
as a proof-of-concept — not deployed, not production, no real funds or
identities. Phase titles were corrected 2026-11-19 where they claimed
more than that.

## Phase 1: Foundation (PoC complete)
- [x] Initialize project structure and documentation.
- [x] Define core data schemas (User, Committee, Proposal).
- [x] Implement basic Quadratic Voting logic.

## Phase 2: Core Engine (PoC complete)
- [x] Identity Layer: Mock/Prototype DID integration.
- [x] Committee Layer: Subject tree implementation.
- [x] Proposal Layer: State machine for lifecycle.

## Phase 3: UI & Integration (PoC complete)
- [x] Develop frontend prototype for Proposal interaction.
- [x] Implement QV and Funding dashboards.

## Phase 4: Refinement & Advanced Features (PoC complete)
- [x] AI-driven impact scoring for proposals.
- [x] Multi-party consensus for milestone payouts.
- [x] Visual Delegation Graph for transparency.

## Phase 5: Autonomous Governance & Scaling (PoC complete)
- [x] Integration of the "Executive Protocol" for repo management. *(Archived 2026-11-19 to `archive/protocol-bot/` — repo maintenance, not governance.)*
- [x] Identity proof-of-humanity. *(Mock/PoC grade — real Sybil resistance is unsolved here; see VISION addendum.)*
- [x] ZKP Identity Layer.
- [x] AI Triage Agent for proposal routing.

## Phase 6: LiquidGov 1.0.1 - Security & Hardening (PoC complete)
- [x] Quadratic Funding Matching Engine.
- [x] Reputation Reward & Automated Decay System.
- [x] Randomized Jury Verification Protocol.
- [x] **Security Engine: Graph-based Sybil Detection cluster analysis.**
- [x] Autonomous Execution Watchdog. *(Archived with the Protocol bot 2026-11-19; starting the server no longer runs it.)*

## Phase 7: Infrastructure & Hardening (PoC complete)
- [x] Multi-token Matching Pool support.
- [x] Formalized Treasury intake API.
- [x] Cross-platform script parity (Unix/Windows symmetry).
- [x] Committee Sunsetting & Resource Recycling logic.

## Phase 8: Voluntary Funding Features (PoC complete) — formerly titled "The Voluntary State"
- [x] Voluntary Tax Routing: Subject-specific matching pools.
- [x] Meritocratic Voice Credits: Stipends based on reputation.
- [x] Emergency Fast-track Governance.
- [x] Expert-weighted Milestone Verification (Weighted Juries).
- [x] Milestone Dispute Resolution System.
- [x] Security: Delegation Chain Depth Analysis for Sybil resistance.

## Phase 9: Scaling & Privacy Experiments (PoC complete) — formerly titled "Global Scaling & Privacy"
- [x] Optimized client-side ZKP generation: Persistent identity storage and async proof generation flow.
- [x] Privacy-preserving Quadratic Funding: MACI-lite blinded contributions to prevent coercion.
- [x] Mobile PWA Hardening: Valid iconography and real-time system notifications for critical events.
- [x] File Storage: **mock** IPFS provider for content-addressed specs and evidence. *(Mock — the word was already in the item; it is not decentralized storage.)*

## Phase 10: The Sovereign Internet
- [ ] Phase 12 — Native Mobile App (iOS/Android) with biometric ZKP signers *(broken into concrete sub-milestones 2026-12-08)*:
  - [x] 12.0 REAL WebAuthn verification (registration ceremony + stored credential keys + cryptographic assertion verification + counter anti-cloning) — **shipped 1.1.140**. The foundation: mobile signers must not port the old simulated signature gap.
  - [x] 12.1 Shared mobile signing API contract + reference TS client SDK — **shipped 1.1.141**: src/contracts/signing.ts (v1.0 wire shapes + SignedAction canonicalization) + src/sdk/mobileSigningClient.ts (fetch-injectable client with ceremony helpers), 10 tests against the real app.
  - [x] 12.2 Server-side SignedAction verification + submission — **shipped 1.1.142**: Ed25519 identity keys, single-use nonces, freshness/dialect checks, shared castVote execution path, 11-test attack battery (237/237 total).
  - [ ] 12.2b React Native shell prototype (same TS, expo-local-authentication bridge to the WebAuthn-equivalent ceremony).
  - [x] 12.3 Attestation trust upgrades — **shipped 1.1.144–1.1.147**: trust transparency + UV option (1.1.144), cert pinning + x5c transparency (1.1.146), signed packed-x5c ceremony through strict mode (1.1.147).
  - [ ] 12.3d (optional, enterprise tier): real chain-to-root-store validation (path building + revocation) — per TODO parity board.
  - [ ] 12.4 Store readiness: signing, CI builds for iOS/Android, TestFlight/Play internal tracks (needs user-supplied developer credentials).
- [x] Cross-chain Treasury Routing (Bridge Integration) — **shipped 2026-12-08 (1.1.126)**: `src/chains/ledger.ts` `ChainLedger` (local-ledger routing with conservation + validation), `GET /bridge/treasury` (per-chain breakdown + oracle USD equivalents), `POST /bridge/route`, `TreasuryRouting` card, 8 tests.
- [x] Automated Jury Selection via On-chain VRF — **shipped 2026-12-08 (1.1.121)**: `src/core/vrf.ts` (HMAC-transcript mock VRF, deterministic + publicly verifiable), API draw/verify routes, `JuryPanel` UI with PASS/FAIL audit, 9 tests. Production upgrade path (Chainlink VRF / RANDAO) is localized to `generateJurySeed`/`selectJury`.
- [x] Production-grade ZKP Circuit optimization — **shipped 2026-12-08 (1.1.128)**: artifact warm-up at boot (15s cold cost moved off the first user), membership-fingerprint group cache (O(n)-per-proof rebuild eliminated), BigInt tree boundary, 4 tests.
- [x] External Oracle integration (Real-world data feeds) — **shipped 2026-12-08 (1.1.123 + 1.1.125)**: `src/core/oracle.ts` (median aggregation, confidence, staleness), `src/core/feeds.ts` `HttpOracleFeed` (CoinGecko, bulk fetch), `OracleScheduler` (5-min auto-refresh), `OraclePanel`, 25 tests.
- [x] Mobile App (PWA) deployment — **shipped 2026-12-08 (1.1.122)**: `PwaStatus` install prompt + offline banner, workbox service worker, verified live via CDP.
- [x] Mobile/biometric verification factor — **shipped 2026-12-08 (1.1.127)**: `src/core/biometric.ts` (WebAuthn-style ceremony: real challenge TTL + single-use replay protection, disclosed simulated signature check), real `navigator.credentials.get` UI ceremony, 9 tests.

> Phase 10 board status (2026-12-08): all short-horizon items complete. The
> only open item is the native mobile app (far-horizon Tier 3 — needs app
> store infra, not just code). Next milestone should be defined from the
> product vision: production deployment hardening or real contract integration.

<!-- Deduplicated 2026-11-17: a second, conflicting "Phase 7: Infrastructure &
     Scalability" and "Phase 8: Mainnet Preparation" block was appended below
     Phase 10 by an earlier protocol sync. Its completed items duplicate
     Phases 7-9 above; its open items are folded into Phase 10. The one
     discrepancy — "Optimized client-side ZKP generation" marked open there
     but complete in Phase 9 — is resolved in favor of Phase 9 (shipped). -->
