# PARITY.md — Competitive Parity Doctrine & Element Inventory

> **Directive (2026-12-09):** every customer-facing surface (web UI, web client,
> mobile app or wrapper, whitelabeled branded pages) must be **visually
> identical in layout and function to comparable competing products BY
> DEFAULT**. Everything we do better than or beyond the competition is kept,
> developed, and celebrated — but **hidden behind a switch** ("Power mode").
> Flipping the switch shows we can do everything they can, *and much more*.

## 1. Why this is the right architecture (not a retreat)

1. **Parity is the proof.** If our default view looks like Tally or Snapshot, a
   reviewer instantly reads "these people can build a governance product." The
   familiar layout carries zero learning cost — their muscle memory works here.
2. **Power mode is the pitch.** One switch converts "same as them" into "same
   as them PLUS VRF juries, oracle-fed treasury, cross-chain routing, device
   signing, biometric identity, ZKP privacy." The delta becomes demonstrable
   instead of argued.
3. **The interface laboratory.** Implementing the *same* element several ways
   (ours, Tally's, Snapshot's, Boardroom's) forces us to understand what each
   element is FOR. Variants can be A/B switched; ordering and prioritization
   get tested against real intuition instead of taste. Efficiency is the end
   state: most-used and most-important elements first, in layouts that earn
   their order.
4. **Whitelabel safety.** A branded deployment defaults to parity — nothing
   exotic leaks into a customer's first impression unless they opt in.

## 2. Competitive set (chosen — adjust freely)

| Product | What it is | Primary surfaces |
|---|---|---|
| **Tally** (docs say "Cactus") | On-chain governance dashboards (the layout gold standard) | DAO Home, Proposals, Proposal page, Delegation/Community, Treasury, Admins |
| **Snapshot** | Off-chain voting spaces | Space page, Proposals (filters/labels), Proposal page (Results/Labels/Timeline), vote modal |
| **Boardroom** | Framework-agnostic governance portal | Overview, Proposals, Voting, Delegation (profiles + vote history), Treasury (Safe integration), My Dashboard |
| **Commonwealth** | Discussion + governance threads | Proposal threads, voting, delegation |
| **Aragon** | DAO management suite | Apps, voting, finance |

## 3. Element inventory — meaning, purpose, appearance, function

### 3.1 Home / Overview (Tally's DAO Home; Boardroom Overview; Snapshot Space page)
| Element | Meaning & purpose | Appearance & function | Our equivalent | Class |
|---|---|---|---|---|
| DAO banner + identity | "Which organization am I in?" | Banner image, avatar, DAO name, token name + supply; social links | Org header block | **Parity** |
| Three stat boxes | At-a-glance health: treasury value, delegate count, proposal count | Three large number cards, each CLICKABLE to its page | Stats row → Treasury / Delegation / Proposals | **Parity** |
| Recent proposals | "What's happening now" | ~8 proposal rows (status badge + title + dates), "View all" link | ProposalList (recent) | **Parity** |
| Rising delegates | "Who holds power" | Top-4 delegate cards with voting power | DelegationGraph / delegate list | **Parity** |
| Linked safes / treasury detail | "Where the money lives" | Gnosis Safe rows → detail pages | TreasuryDashboard | **Parity** |
| Governance health / participation | "Is this DAO alive?" | Charts of participation over time | CycleTrends | **Parity** |
| Admins + contract parameters | "Who runs it, under what rules" | Admin list, contract addresses, params | Settings/params section | **Parity** |
| Notifications | "Don't miss a vote" | Bell + subscription toggle | NotificationBell | **Parity** (1.1.154; persistence 1.1.155) |
| Governance health telemetry (ops-level) | Operator diagnostics | Route health, latency, daemon status | HealthDashboard, TaskMonitor, PwaStatus | **Power** |

### 3.2 Proposals list (Tally Proposals; Snapshot Space/Proposals)
| Element | Meaning & purpose | Appearance & function | Our equivalent | Class |
|---|---|---|---|---|
| Status filter | Narrow by lifecycle state | Dropdown: any/pending/active/closed (Snapshot); active-on-top + past below (Tally) | ProposalList filter | **Parity** |
| Label/category filter | Narrow by topic | Label chips (Snapshot Labels) | Subject filter | **Parity** |
| Search | Find by title | Search box (debounced) | ProposalList search | **Parity** |
| Infinite scroll / Load more | Browse history | Scroll-triggered paging | Pagination | **Parity** |
| New proposal button | "Have your say" | Primary button (+ governor picker on multi-space orgs) | ProposalForm | **Parity** |
| Voting-power indicator | "Can I vote here?" | Small power readout bound to the space | PowerBreakdown | **Parity** |

### 3.3 Proposal page (the decision screen — all competitors)
Canonical questions (per DAO-governance UX research): **what am I voting on ·
deadline · current sentiment · how much my vote counts · what happens if it passes.**
| Element | Meaning & purpose | Appearance & function | Our equivalent | Class |
|---|---|---|---|---|
| Title + 2-sentence summary | The decision in plain words | Top of page; full text below | Proposal detail header | **Parity** |
| On-chain effects | "What changes if it passes" | Money/contracts/settings in words; raw calldata behind "show details" | Effects/execution section | **Parity** |
| Status badge + countdown | Lifecycle clarity | Pending/Active/Canceled/Defeated/Succeeded/Queued/Expired/Executed + time left in days/hours | Status chip + dates | **Parity** |
| Results bar | Current sentiment | For/Against/Abstain totals vs quorum, visual bar | Tally bars | **Parity** |
| Proposer + discussion link | Provenance | Name/address + forum link | Proposer field | **Parity** |
| Vote controls | Informed consent | For / Against / Abstain buttons + optional comment → confirm modal → wallet signature | ActionPanel (vote) | **Parity** |
| Timeline | History of the proposal | Created → start → end → execution events | Timeline section | **Parity** |
| Your voting power | "How much does my vote count" | Inline power readout | PowerBreakdown | **Parity** |
| **Milestone VRF jury** | Randomly-drawn citizen jury per milestone | JuryPanel (deterministic draw + attestations) | JuryPanel | **Power** |
| **Signed-action envelope** | Device-signed votes with proof of who authorized them | SignedAction submission UI | SigningKeyCard + signed dispatcher | **Power** |

### 3.4 Delegation (Tally Community/Delegates; Boardroom Delegation; Snapshot delegates)
| Element | Meaning & purpose | Appearance & function | Our equivalent | Class |
|---|---|---|---|---|
| Delegate list | Choose who holds your power | Ranked list (⚠ default-sort is a design decision: biggest-first reinforces rich-get-richer — offer activity sorts too) | Delegate list | **Parity** |
| Delegate profile | Trust judgment | Statement, recent votes, reply rate | Delegate cards | **Parity** |
| Delegated-to view | "Who has my power" | Plain-language current delegation + one-click undo | DelegationGraph + delegate action | **Parity** |
| Compare delegates | Decision support | Side-by-side two-delegate compare | CompareDelegates | **Parity** (1.1.156) |
| Per-space delegation rules | Nuanced control | "All to Ana except Treasury votes → Sam" | Subject-scoped delegation (we have this!) | **Parity** (already ahead) |

### 3.5 Treasury (Tally Treasury; Boardroom Treasury; Snapshot treasury)
| Element | Meaning & purpose | Appearance & function | Our equivalent | Class |
|---|---|---|---|---|
| Asset list | "What's in the vault" | Token rows: symbol, balance, USD value | TreasuryDashboard | **Parity** |
| Linked safes | Custody map | Safe rows → detail | — | **Gap** |
| Activity/payments | Money movement | Transfer history table | Transactions list | **Parity** |
| **Cross-chain routing ledger** | Multi-chain treasury conservation | ChainLedger with conserving routes | TreasuryRouting + BridgePanel | **Power** |
| **Oracle-fed valuations** | Real price feeds (Chainlink + Uniswap TWAP, median) | OraclePanel feed table | OraclePanel | **Power** |

### 3.6 Identity / Profile (Tally profile; Boardroom My Dashboard)
| Element | Meaning & purpose | Appearance & function | Our equivalent | Class |
|---|---|---|---|---|
| Profile card | "Who am I here" | Name, address, avatar, badges | IdentityWidget / IdentityView | **Parity** |
| My voting history | Accountability | Past votes table | User transactions | **Parity** |
| My delegation state | Control | Delegated-to + edit | DelegationGraph | **Parity** |
| **Biometric/WebAuthn identity** | Real device attestation | Ceremony flow + trust transparency | IdentityView ceremony | **Power** |
| **Device signing keys** | Non-extractable Ed25519 action keys | SigningKeyCard | SigningKeyCard | **Power** |
| **Attestation trust panel** | fmt/pins/UV posture | Trust metadata display | biometric-status trust | **Power** |

## 4. Power-only catalog (hidden by default, always developed)

| Feature | Why it's beyond competition | Surface |
|---|---|---|
| VRF milestone juries | Deterministic HMAC-drawn citizen juries | JuryPanel |
| Oracle-fed treasury | Chainlink + Uniswap TWAP cross-validated medians | OraclePanel |
| Cross-chain routing | Conserving ChainLedger across chains | BridgePanel, TreasuryRouting |
| Biometric identity | Real WebAuthn verification + attestation trust transparency | IdentityView ceremony, trust panel |
| Device signing keys | Non-extractable Ed25519, SignedAction envelopes | SigningKeyCard |
| ZKP pipeline | Semaphore proofs (optimized, cached) | ZKP surfaces |
| Ops telemetry | Route health, request IDs, JSON logs, task monitor | HealthDashboard, TaskMonitor, PwaStatus |

## 5. The switch

- **`DisplayMode` context** (`frontend/src/displayMode.tsx`): `'parity'` (default)
  or `'power'`, persisted in `localStorage` (`liquidgov-display-mode`).
- `<PowerOnly>` wraps every power surface; parity is what renders otherwise.
- The mode toggle lives in the app header, labeled plainly:
  **Parity view** (what everyone else shows) ↔ **Power view** (everything we've got).
- Whitelabeled deployments: default parity; the toggle is locked off via
  `isPowerLocked()` (`src/shared/powerLock.ts`, re-exported by `frontend/src/displayMode.tsx`) — either the `?power=off`
  query param (also `?power=0` / `?power=locked`) or the
  `window.__LIQUIDGOV_POWER_LOCKED__ = true` deployment flag (inline script in
  a branded `index.html`). Locked deployments boot parity (stored 'power'
  ignored), `setMode` is a parity-forcing no-op, and the toggle renders
  nothing. Pure frontend slice — no backend change; verified 1.1.158
  (`tsc` root + frontend, `vite build`, 12/12 unit tests green; interactive
  `?power=off` check pending a browser pass).

## 6. Interface laboratory (how variants evolve)

1. Each parity element above is a **slot** (e.g. `proposal-list`, `delegate-rank`).
2. A slot may carry multiple **variants** (`tally`, `snapshot`, `ours`) switchable
   per user or per deployment — implementing the same element multiple ways is
   how we learn what it's actually for.
3. Variants compete on: time-to-decision, misclick rate, mobile fit, and
   subjective clarity. Losers get archived in `frontend/src/variants/archive/`,
   never deleted (nondestructive doctrine).
4. End state: the ordering is earned — most important / most used first.

## 7. Parity gaps to close (tracked in TODO.md)

- [x] Notification bell + proposal subscriptions (Tally) — DONE 1.1.154 (persistence 1.1.155).
- [x] Compare-delegates view (design-study pattern) — DONE 1.1.156.
- [x] Linked safes / custody map on treasury — DONE 1.1.158 (custody-as-view `src/core/custody.ts` + `GET /treasury/safes` + `LinkedSafes` card; TODO/CHANGELOG verified).
- [x] Proposal "show details" raw calldata fold-down — DONE 1.1.157.
- [x] Multi-space proposal merge + space dropdown (Snapshot multi-governor pattern) — DONE 1.1.158 (committees-as-spaces union semantics; TODO/CHANGELOG verified).
- [x] Whitelabel config: disable the Power toggle per deployment — DONE 1.1.158 (`src/shared/powerLock.ts`; 12/12 unit tests green; interactive `?power=off` check pending a browser pass).
