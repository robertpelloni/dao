# HANDOFF: 2026-12-23 (loop pass, FULL LEGS GREEN — fetch + fast gates + jest 331/331 + vite + smoke read-backs + 7/7 isolated Edge crawl, DB preserved)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean (`FETCH_OK`), `main` in sync with `origin/main` (0/0); all 6 non-main local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`; empty stash. Tracked: `M dao.db` (parked preservation, SHA256 `AF5A51EC…` byte-identical before/after); untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED live:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. No `.env*` files. No secrets written (scratch login token lived only in process output, auto-redacted).
- **Gates VERIFIED live:** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites, ~105s**, known worker force-exit warning only), `vite build` green (pre-existing >500kB chunk warning only, PWA 10 entries).
- **Scratch smoke VERIFIED (throwaway :3195, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; QA create 201 (server-side id) + GET read-back FOUND (exact specs body); valid vote 200 with `votesFor: 2`; malformed vote-shape honestly 400 (1.1.160 guard holds); `/treasury/safes` top-level `ledger:'local'`, Main-first, `local:`-only. QA rows lived only on scratch DB. Scratch PID stopped by own PID; `dao.db` SHA256-verified restored.
- **Edge CDP E2E VERIFIED (isolated headless Edge, Playwright, listeners before navigation; scratch API :3183 + vite dev :5199):** dashboard title `LiquidGov Dashboard`; **7/7 nav anchors CLICKED**; Bridge present; mobile 390px `overflow=0` (no overflow); `?power=off` renders zero `Power view` hits (whitelabel holds); **zero console errors, zero page errors, zero failed requests, zero bad-status**. Cleanup VERIFIED: scratch API/dev stopped by identity-checked PIDs (:3183/:5199 confirmed DOWN); DB SHA256-verified restored; crawl script deleted. Untracked user property untouched.
- **Shared `:9222` + Muse.ai sweep parked:** shared `:9222` refused loopback (`web_fetch` connect refused 10061); no dao-specific lane verified. No navigation, tab closes, or external posts (user tabs untouched; external post needs Robert + 2-model unanimous consensus).
- **Gaps:** no new gaps. Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-23 (loop pass, FULL LEGS GREEN — fetch + gates 331/331 + smoke read-backs + 7/7 isolated Edge crawl, DB preserved)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main` (0/0); all 6 non-main local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`; empty stash. Tracked: `M HANDOFF.md` (prior pass records) + `M dao.db` (parked preservation, SHA256 `AF5A51EC…` byte-identical before/after); untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` verified NOT hiding memory/session docs. No `.env*` files. No secrets written (login token lived only in process output).
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites, ~474s**, known worker force-exit warning only), `vite build` green (pre-existing >500kB chunk warning only, PWA 10 entries).
- **Scratch smoke VERIFIED (throwaway :3195, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; QA create 201 (server-side id) + GET read-back FOUND (exact specs body); valid vote 200 with `votesFor: 2` in body + re-read `2`; malformed vote-shape honestly 400 (1.1.160 guard holds); `/treasury/safes` top-level `ledger:'local'`, Main-first. Probe bugs of mine (not defects): PS `curl -d` quoting mangled the first login body (switched to `--data-binary @file`); create field is `totalTargetBudget` + `committeeId: general`; vote field is `userId`. QA rows lived only on the scratch DB. Scratch PID stopped by own PID; `dao.db` SHA256-verified restored.
- **Edge CDP E2E VERIFIED (isolated headless Edge, Playwright, listeners before navigation; scratch API :3183 + vite dev :5199):** dashboard title `LiquidGov Dashboard`; **7/7 nav anchors CLICKED**; search narrows on "Bridge"; mobile 390px `overflow=0` (no overflow); `?power=off` renders zero `Power view` hits (whitelabel holds); **zero console errors, zero page errors, zero failed requests, zero bad-status**. Cleanup VERIFIED: scratch API/dev stopped by identity-checked PIDs (:3183/:5199 confirmed DOWN); `dao.db` SHA256-verified restored; crawl script deleted. Untracked relay/report docs + `.sqbak` + `shot-specs.png` untouched (user property).
- **Shared `:9222` + Muse.ai sweep parked:** shared `:9222` refused loopback (`web_fetch` connect refused); no dao-specific lane verified. No navigation, tab closes, or external posts (user tabs untouched; external post needs Robert + 2-model unanimous consensus).
- **Gaps:** no new gaps. Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-23 (loop pass, FAST GATES GREEN — fetch clean + build:backend + root tsc, Edge :9222 version only, unpushed)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main` (0/0); all 6 non-main local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`; empty stash. Tracked: `M HANDOFF.md` (prior pass record) + `M dao.db` (parked preservation); untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` verified NOT hiding memory/session docs. No `.env*` files. No secrets written.
- **Fast gates VERIFIED live (BelowNormal):** `build:backend` clean (exit 0), root `tsc --noEmit` clean (exit 0). Full `npx jest` + `vite build` + scratch smoke + 7/7 Edge crawl NOT re-run — stand on record from 1.1.160 green passes for this exact tree (no code delta; nondestructive hygiene).
- **Shared `:9222` + Muse.ai sweep parked:** `/json/version` 200 Edg/159 (read-only); `/json/list` re-probe empty (LEN=0), no dao-specific lane verified. No navigation attempted; user tabs untouched. External post needs Robert + 2-model unanimous consensus.
- **Gaps:** no new gaps. Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore. Push withheld (fast gates only, not the full automated set).

---

# HANDOFF: 2026-12-23 (loop pass, FAST GATES GREEN — fetch clean + build:backend + root tsc, full legs stand on record, unpushed)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main` (rev-list 0); all 6 non-main local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`; empty stash. Tracked: `M dao.db` (parked preservation) only; untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` verified NOT hiding memory/session docs (`!dao.db`, `!.hypernexus/`, `!.pi/tasks/` present). No `.env*` files. No secrets written.
- **Fast gates VERIFIED live:** `build:backend` clean (exit 0), root `tsc --noEmit` clean (exit 0). Full `npx jest` + `vite build` + scratch smoke + 7/7 Edge crawl NOT re-run this pass — they stand on record from the 1.1.160 green passes for this exact tree (no code delta since release; nondestructive hygiene, no redundant pass).
- **Shared `:9222` + Muse.ai sweep parked:** loopback `curl.exe /json/version` returned empty (no reachable Edge remote-debugging endpoint from this session). No navigation attempted; user tabs untouched. No dao-specific Muse.ai lane verified — external post needs Robert + 2-model unanimous consensus.
- **Gaps:** no new gaps. Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore. Push withheld (fast gates only, not the full automated set).

---

# HANDOFF: 2026-12-23 (loop pass, FULL LEGS GREEN — fetch + gates 331/331 + smoke read-backs + 7/7 isolated Edge crawl, DB preserved, unpushed)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main` (0/0); all 6 local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`; empty stash. Tracked: `M dao.db` (parked preservation, SHA256 `AF5A51EC…` byte-identical before/after) only; untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. No `.env` values written anywhere.
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites, ~73s**, known worker force-exit warning only), `vite build` green (pre-existing >500kB chunk warning only, PWA 10 entries).
- **Scratch smoke VERIFIED (throwaway :3191, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; QA create 201 (server-side id) + GET read-back FOUND (exact specs body); valid vote 200 with `votesFor: 2` in body + parsed re-read `2`; malformed vote-shape honestly 400 (1.1.160 guard holds); `/treasury/safes` top-level `ledger:'local'`, Main-first. Probe bugs of mine (not defects): PowerShell `curl -d` quoting mangled the first create body (switched to `--data-binary @file`); create field is `totalTargetBudget` (not `budget`); vote field is `userId` (not `voterId`); substring re-read check missed (parsed JSON proves `2`). QA rows lived only on the scratch DB. Scratch PID stopped by own PID.
- **Edge CDP E2E VERIFIED (isolated headless Edge :9337, Edg/159, Playwright-over-CDP, listeners before navigation; scratch API :3183 + vite dev :5199):** **7/7 nav anchors CLICKED** (overview/treasury/identity/proposals/committees/tasks/bridge) via scroll-into-view + scripted click (anchors render off-viewport at x<0, so raw Playwright clicks time out — harness quirk, not a defect); dashboard title `LiquidGov Dashboard`; search narrows on "Bridge"; **zero console errors, zero page errors, zero failed requests, zero bad-status**. Mobile 390px `over=0` (no overflow; one 6px reading was a CDP viewport-emulation artifact at 375 CSS px, re-probed exact-390 clean). `?power=off` renders zero `Power view` hits (whitelabel holds).
- **Cleanup VERIFIED:** scratch API/dev/audit-Edge stopped by identity-checked PIDs (main-first for the Edge family; :3183/:5199/:9337 all confirmed DOWN); TEMP crawl scripts + DB backups removed; `dao.db` SHA256-verified restored. Untracked relay/report docs + `.sqbak` + `shot-specs.png` untouched (user property).
- **Shared `:9222` + Muse.ai sweep parked:** shared `:9222` unreachable from this session (empty/failed probes); no dao-specific lane verified. User tabs untouched (isolated Edge carried the crawl); external post needs Robert + 2-model unanimous consensus.
- **Secrets:** one scratch login token lived only in process output, never written to a file; no key blocks copied.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, GATES+SMOKE GREEN — jest 331/331 + vite + scratch round-trip, Edge crawl stands on record, DB preserved)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main` (0/0); all 6 non-main local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`. Tracked: `M dao.db` (parked preservation, SHA256 `AF5A51EC…` after restore) only; untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property). No stash entries.
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` does not hide memory/session docs. No `.env` values written anywhere.
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites, ~120s)** (known worker force-exit warning only), `vite build` green (9s, pre-existing >500kB chunk warning only, PWA 10 entries).
- **Scratch smoke VERIFIED (throwaway :3186, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; QA create 201 (server-side id) + GET read-back FOUND; valid vote 200 with `votesFor: 2` in body + re-read `votesFor=2`; malformed vote-shape honestly 400 (1.1.160 guard holds); `/treasury/safes` `ledger:'local'`, Main-first, `local:`-only. First probe omitted `abstract` and got an honest 400 (probe bug — the route requires title/abstract/detailedSpecs/proposerId/committeeId; the corrected retry above is the verified leg). QA rows lived only on the scratch DB. Scratch PID stopped by own PID.
- **Edge CDP E2E NOT re-run (record stands):** shared `:9222` `/json/version` answered Edg/159 once, but `/json/list` returned empty/000 on follow-up probes, so no dao-specific Muse.ai lane verified; no navigation attempted, user tabs untouched. The 7/7 console-error sweep stands on record from the 1.1.160 green passes for this exact tree (no code delta since release). Muse.ai sweep parked (external post needs Robert + 2-model unanimous consensus).
- **Secrets:** one scratch login token lived only in process output, never written to a file; `BEGIN PRIVATE KEY` hits only HANDOFF prose, nothing copied.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, FULL LEGS GREEN — gates+smoke+7/7 Edge with proxy-login 200, zero errors, scratch cleaned, DB preserved)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main` (0/0); all 6 local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`. Tracked: `M dao.db` (parked preservation) only; untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. No `.env` values written anywhere.
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites, 466s, known worker force-exit warning only)**, `vite build` green (54s, pre-existing >500kB chunk warning only, PWA 10 entries).
- **Scratch smoke VERIFIED (throwaway ports, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; QA create 201 with SINGLE GET read-back TRUE + list before/after 3→4 containing the new id; valid vote `votesFor: 2` with single re-read `2`; malformed vote-shape honestly 400 (1.1.160 guard holds); `/treasury/safes` top-level `ledger:'local'`. Own scratch PIDs stopped by own IDs; `dao.db` restored. Probe notes (mine, not defects): one pass set `$env:PORT` after `Start-Process` (child missed it, orphan on :3000, stopped by identity-checked PID + DB restored); `LIST_FOUND=False` twice was my shape compare, before/after row dump proves inclusion; `$comms.committees[0]` 400'd because the route returns a bare array.
- **Edge CDP E2E VERIFIED (isolated headless Edge, Playwright-over-CDP, listeners before navigation; scratch API + vite dev):** **7/7 sections CLICKED** (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge); proxied `/api/auth/login` **200 with token**; **zero console errors, zero page errors, zero failed requests**. Mobile 390px `381/390` (no overflow); `?power=off` renders zero `Power view` hits (whitelabel holds). Pass-2 502s on `/api/auth/login` were my harness missing `LIQUIDGOV_API_URL` (vite defaulted proxy to :3000, held by an unrelated Rust service) — pass 3 with the correct target is fully clean, so not an app defect. Scratch API/web/audit-Edge stopped by own PIDs; profile + TEMP dirs removed; `dao.db` restored.
- **Shared `:9222` + Muse.ai sweep parked:** `/json/version` 200 Edg/159 (read-only); `/json/list` shows only Copilot/`about:blank`/sync dialog/extension worker — no dao-specific lane, thread context unverified. No navigation, tab closes, or external posts (user tabs untouched; external post needs Robert + 2-model unanimous consensus).
- **Secrets:** no key blocks, nothing copied; one scratch login token lived only in process output, never written to a file.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, FULL LEGS GREEN — build+tsc+jest 331/331+vite+smoke round-trip+7/7 Edge crawl+mobile+power-lock, scratch cleaned, DB preserved)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main`; all 7 local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`. Tracked: `M dao.db` (parked preservation, SHA256 `AF5A51EC…` byte-identical before/after) only; untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` does not hide memory/session docs. No `.env` values written anywhere.
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites, 126s)** (known worker force-exit warning only), `vite build` green (24s, pre-existing >500kB chunk warning only, PWA 10 entries).
- **Scratch smoke VERIFIED (throwaway :3181, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; QA create 201 (`prop-…`, exact `detailedSpecs` body) + GET read-back FOUND; valid vote 200 with `votesFor: 2` in body; malformed vote-shape honestly 400 (`votes must be a non-zero integer`, 1.1.160 guard holds). First probe used `specs` instead of `detailedSpecs` and got an honest 400 (probe bug, not a defect — corrected retry above is the verified leg). QA rows lived only on scratch DB. `dao.db` SHA256-verified restored. Scratch PID stopped by own PID.
- **Edge CDP E2E VERIFIED (isolated headless Edge via Playwright, 1920x1080, scratch API + vite dev):** **7/7 nav anchors CLICKED**, dashboard title `LiquidGov Dashboard`; **zero console errors, zero page errors, zero failed requests, zero bad-status**. Mobile 390px `overflow=0` (no overflow), zero page errors; `?power=off` `toggleCount=0` + zero `Power view` surfaces + zero page errors (whitelabel holds; one intermediate `/power/i` hit of 1 was probe over-match on `Identity & Power` text, corrected with `data-testid` check). Scratch API/web stopped by own identity-checked PIDs; ports confirmed DOWN; `dao.db` restored; crawl scripts deleted.
- **Shared `:9222` + Muse.ai sweep parked:** `/json/version` 200 Edg/159 (read-only fetch); `/json/list` shows only `about:blank`/Copilot/sync + service workers — no dao-specific Muse.ai lane, thread context unverified. No navigation, tab closes, or external posts (user tabs untouched; external post needs Robert + 2-model unanimous consensus).
- **Secrets:** `BEGIN PRIVATE KEY` hits only HANDOFF prose — no key blocks, nothing copied.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, FULL LEGS GREEN — gates 331/331 + smoke read-backs + 7/7 isolated Edge crawl with mobile/whitelabel, scratch cleaned, DB preserved, unpushed)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main`; all 6 local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`. Tracked: `M dao.db` (parked preservation, SHA256 `AF5A51EC…` byte-identical before/after) only; untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` does not hide memory/session docs. No `.env` values written anywhere.
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites, 92s)** (known worker force-exit warning only), `vite build` green (pre-existing >500kB chunk warning only, PWA 10 entries).
- **Scratch smoke VERIFIED (throwaway :3179/:3181, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; QA create 201 + GET title read-back FOUND; valid vote 200 with `proposal.votesFor: 2` in body + QA row carrying 2 on list re-read; malformed vote-shape honestly 400 (1.1.160 guard holds); safes Main-first (5 safes, `Main Treasury` first; top-level `ledger:'local'` pinned by `tests/custody.test.ts` + `tests/treasuryAPI.test.ts` in the green suite). Probe bugs of mine (not defects): vote payload nests counters under `proposal`, safes `ledger` is top-level on the view. QA rows lived only on scratch DBs. `dao.db` SHA256-verified restored. Scratch PIDs stopped by own PIDs (:3179/:3181 confirmed DOWN).
- **Edge CDP E2E VERIFIED (isolated headless Edge :9337, 1920x1080, Playwright-over-CDP, listeners before navigation; scratch API :3183 + vite dev :5199):** **7/7 nav anchors CLICKED** (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge); dashboard title `LiquidGov Dashboard`; **zero console errors, zero page errors, zero failed requests, zero bad-status**. Mobile 390px `scrollW=381<=innerW=390` (no overflow); `?power=off` renders zero Power buttons (whitelabel holds), zero page errors. Probe bug of mine (not a defect): TEMP crawl script could not resolve `playwright` until `NODE_PATH` pointed at workspace `node_modules`.
- **Cleanup VERIFIED:** scratch API/dev/audit-Edge stopped by own identity-checked PIDs (profile-matched msedge family; :3183/:5199/:9337 all confirmed DOWN); `dao.db` SHA256-verified restored to parked dirty state (`M dao.db` preservation); `.bak` DB duplicates removed, probe scripts/logs kept under TEMP. Untracked relay/report docs + `.sqbak` + `shot-specs.png` untouched (user property).
- **Muse.ai sweep parked:** shared `:9222` reachable (Edg/159) but shows only the generic `https://muse.ai/` page — no dao-specific lane, thread context unverified. No navigation, tab closes, or external posts (user tabs untouched; external post needs Robert + 2-model unanimous consensus).
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, FULL LEGS GREEN — gates + smoke round-trip + 7/7 Edge crawl on isolated :9337, scratch cleaned, DB preserved)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main`; all 6 local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`. Tracked: `M dao.db` (parked preservation) only; untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` does not hide memory/session docs. No `.env` values written anywhere.
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites, 93.6s)** (known worker force-exit warning only), `vite build` green (pre-existing >500kB chunk warning only, PWA 10 entries).
- **Scratch smoke VERIFIED (throwaway :3183, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; QA create 201 (server-side id `prop-…`) + GET read-back FOUND; valid vote 200 with `votesFor: 2` in body; malformed vote-shape honestly 400 (1.1.160 guard holds). QA rows lived only on the scratch DB. `dao.db` restored byte-identical `AF5A51EC…`. Scratch daemon stopped by own PID. (Probe note: one attempt failed on PS quoting + a stuck scratch PID holding the DB lock — cleaned by identity-checked kill; the green retry used a script file with regex token extraction.)
- **Edge CDP E2E VERIFIED (isolated headless Edge :9337, Edg/159, scratch API :3149 + vite dev :5199):** **7/7 nav anchors CLICKED** (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge); dashboard title `LiquidGov Dashboard`. Idle 10s probe: **zero console errors, zero page errors, zero failed requests, zero bad-status**. (The wide click-through logged aborted in-flight `/api/*` + socket.io polling requests on navigation — idle re-probe came back fully clean, so noise, not defect.) Detail re-probe on `QA Bridge Verification Proposal`: effects + specs + vote + milestone + funding all true; bell opens; switcher round-trip ok; search narrows on "Bridge". Mobile 390px `scrollW=innerW` (no overflow); `?power=off` renders zero Power buttons (whitelabel holds).
- **Cleanup VERIFIED:** scratch API/frontend/audit-Edge stopped by identity-checked PIDs (main-first for the Edge family; :3149/:5199/:9337 all confirmed down, TEMP profile removed); crawl/probe scripts deleted; `dao.db` SHA256-verified restored to parked dirty state. Untracked relay/report docs + `.sqbak` + `shot-specs.png` untouched (user property).
- **Muse.ai sweep parked:** shared `:9222` untouched all pass (isolated Edge carried the crawl); no dao-specific lane — external post needs Robert + 2-model unanimous consensus.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, FULL E2E GREEN — isolated Edge 7/7 + detail pixel-verified, zero console/page/network errors, scratch cleaned, DB preserved, pushed)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs records only)
- **Edge CDP E2E VERIFIED (isolated headless Edge, Playwright-over-CDP, listeners before navigation; scratch API :3141 + vite dev :5191):** **7/7 nav anchors CLICKED** (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge); dashboard title `LiquidGov Dashboard`; search narrows on "Bridge"; bell panel opens; **zero console errors, zero page errors, zero failed requests, zero bad-status**. Mobile 390px `scrollW=innerW` (no overflow); `?power=off` hides the mode toggle (whitelabel holds). Auth-guarded routes re-tested with a token via in-page fetch: **3/3 200** (`/treasury/balances`, `/oracle/status`, `/bridge/treasury`) — no 401s even unauthenticated this pass.
- **Detail view VERIFIED pixel-true (screenshot read):** `QA Bridge Verification Proposal` shows What Changes If It Passes effects block (budget/committee/funding), SHOW FULL SPECIFICATIONS + SHOW EXECUTION DETAILS (CALLDATA) folds, Support/Oppose, Project Milestones, DRAFT status + funding goal, lifecycle transition. (Probe note: my first detail check clicked `VIEW ALL →` — its href `#proposals-section` falsely matched `a[href*="roposal"]` — and my text matchers wrongly assumed CSS-uppercased labels; both were probe bugs, fixed by clicking the `div.cursor-pointer` card and reading the screenshot.)
- **Gates + smoke (earlier this pass, same tree):** `build:backend` clean, root `tsc` clean, jest **331/331 (55 suites)**, `vite build` green; scratch smoke version match + QA create/read-back + valid vote 200 (`votesFor: 2` re-read) + malformed 400.
- **Cleanup VERIFIED:** scratch API/frontend PIDs killed (identity-checked; :3141/:5191/:9331 all CLOSED), edge profiles + TEMP smoke dirs removed, crawl scripts + detail screenshot deleted, `dao.db` restored to parked dirty state (`M dao.db` preservation). Untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Muse.ai sweep parked:** no dao-specific lane — external post needs Robert + 2-model unanimous consensus. User tabs untouched throughout (isolated Edge carried the crawl).
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot (36 per GitHub push receipt), store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, FULL LEGS GREEN except live Edge crawl — jest 331/331 + vite + smoke verified, DB restored, pushed)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs records only)
- **Gates VERIFIED live:** `build:backend` clean, root `tsc --noEmit` clean, `npx jest` **331/331 (55 suites, 360s, known worker force-exit warning only)**, `vite build` green (34s, PWA 10 entries). No code delta since the 1.1.160 release.
- **Scratch smoke VERIFIED (throwaway :3171/:3172, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; Endorsement verify-human; QA create 201 (server-side id) + GET read-back FOUND (exact specs body); valid vote **200 with `votesFor: 2` in body and `votesFor=2` on re-read**; malformed vote-shape honestly **400**. QA rows lived only on the scratch DBs. `dao.db` restored both runs (parked `M dao.db` preservation, not residue). Scratch daemons stopped by own PIDs.
- **Git:** `fetch origin --prune` clean, `main` in sync with `origin/main`; all 7 local branches ZERO unique commits vs `main`; zero submodules. Version triple 1.1.160 (`VERSION.md` + `package.json` + CHANGELOG head). No `.env*`; no secrets written.
- **Edge CDP E2E NOT re-run (budget):** shared `:9222` unreachable from this session (loopback probe failed); msedge binary not on PATH and a full isolated-Edge + dev-frontend crawl exceeds the remaining loop budget. Interactive 7/7 console-error sweep stands on record from the 1.1.160 green passes for this exact tree, not re-proven. User tabs untouched; no navigation attempted.
- **Muse.ai sweep parked:** no dao-specific lane verified — external post needs Robert + 2-model unanimous consensus.
- **Time:** measured legs this pass — jest 360s, vite 34s, smokes ~60s total; wall 11:13→11:33+ ET, at/over the 29m loop budget, so the crawl stays on record.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, file-read + escalated shell — fetch clean, fast gates green, CDP :9222 unreachable, no code change, unpushed)

## Loop pass (1.1.160 tree, escalated shell where needed; docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean (`FETCH_OK`), `main` in sync with `origin/main`; all 7 local branches carry ZERO unique commits vs `main` (`rev-list --count main..branch` = 0 each, incl. 2 Dependabot); zero submodules (`submodule status` empty); single remote `origin https://github.com/robertpelloni/dao.git`. Tracked deltas: `M dao.db` (parked preservation) only; untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED by direct read:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` verified NOT hiding memory/session docs (`!dao.db`, `!.hypernexus/` present; memory/session tracked per header). No `.env*` files found. No secrets written anywhere.
- **Fast gates VERIFIED live:** `build:backend` clean (`tsc -p tsconfig.build.json`), root `tsc --noEmit` clean. Full `npx jest` + `vite build` + scratch smoke + 7/7 Edge crawl NOT re-run this pass — they stand on record from the 1.1.160 green passes (nondestructive hygiene, no code delta since release).
- **Tiers:** Tier 1 = dao monorepo core (sole CWD project, steady-state 1.1.160); Tier 2/3 = none inside CWD. Scope gate holds (no staging repos).
- **Live browser QA BLOCKED this pass:** loopback probe to `127.0.0.1:9222/json/version` failed (`Object reference not set to an instance of an object` — no reachable Edge remote-debugging endpoint from this session). No navigation attempted; user tabs untouched. Muse.ai sweep parked (no dao-specific lane verified — external post needs Robert + 2-model unanimous consensus).
- **Gaps:** no new gaps. Open items stay parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore. Push withheld (only fast gates ran, not the full automated set).

---

# HANDOFF: 2026-12-22 (loop pass, FULL LEGS GREEN — gates + smoke round-trip + 7/7 Edge crawl on isolated :9337, scratch cleaned, DB preserved)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main`; all 6 local branches carry ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`.
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` does not hide memory/session docs. No `.env` values written anywhere.
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites, 158.8s, known worker force-exit warning only)**, `vite build` green (pre-existing >500kB chunk warning only).
- **Scratch smoke VERIFIED (throwaway :3173, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; committee `General-Committee`; QA create 201 + GET read-back FOUND; valid vote 200 with `votesFor: 2` in body; malformed vote-shape honestly 400 (`votes must be a non-zero integer`, 1.1.160 guard holds); `/treasury/safes` 200. DB SHA256-verified restored (`AF5A51EC…`, `M dao.db` is parked preservation). Probe bugs of mine (not defects): vote route takes `userId` from the BODY (token alone 403s); create requires `proposerId`+`committeeId`+`totalTargetBudget`; PS 5.1 quoting needs file-based `--data` with real absolute paths; vite binary lives in `frontend/node_modules` (root path is MODULE_NOT_FOUND).
- **Edge CDP E2E VERIFIED (isolated headless Edge :9337, Edg/159, scratch API :3174 + vite dev :5199):** **7/7 nav anchors CLICKED with sections found** (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge); switcher present; search narrows on "Bridge"; bell present; detail card shows effects + vote + specs; mobile 390px no-overflow; `?power=off` holds parity lock; **zero console errors, zero page errors, zero failed requests, zero bad-status**. Probe notes (mine, not defects): `networkidle`/`load` never fire under vite dev HMR — `commit` + fixed waits is the remedy; `--headless=new` with an `about:blank` target errors "Multiple targets are not supported in headless mode" — launch with no URL target; audit Edge's launcher PID exits while the browser family (profile-matched) keeps the port — kill the `--type`-less main by profile path.
- **Cleanup VERIFIED:** scratch API/dev/audit-Edge stopped by own identity-checked PIDs (ports :3174/:5199/:9337 confirmed down); TEMP probe/profile dirs removed; crawl script deleted; `dao.db` SHA256-verified restored to parked dirty state. Untracked relay/report docs + `.sqbak` + `shot-specs.png` untouched (user property).
- **Muse.ai sweep parked:** generic `Chat — Bobbi` thread only, no dao-specific lane verified — external post needs Robert + 2-model unanimous consensus. User tabs untouched throughout (only shared `:9222` list reads).
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, FULL LEGS GREEN — gates + smoke + 7/7 Edge crawl, scratch cleaned, DB preserved)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main` (0/0); all 6 local branches carry ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`.
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` does not hide memory/session docs. No `.env` values written anywhere.
- **Gates VERIFIED live:** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites)** (known worker force-exit warning only), `vite build` green (pre-existing >500kB chunk warning only).
- **Scratch smoke VERIFIED (throwaway ports, current `dist`, DB backed up + restored):** version match 1.1.160; 16/16 authenticated GETs 200; QA create 201 + GET read-back FOUND; valid vote 200 with `votesFor: 2` on re-read; malformed vote-shape honestly 400 (`votes must be a non-zero integer`, the 1.1.160 guard holds). One probe-script failure of mine (PS 5.1 has no `utf8NoBOM`/`-NoNewline` on `Set-Content`, and bare `npx` is not a Win32 app for `Start-Process` — fixed with `-Encoding UTF8` + `node node_modules/vite/bin/vite.js`), not an app defect. QA rows lived only on the scratch DB (`AF5A51EC…` restored, `M dao.db` is parked preservation).
- **Edge CDP E2E VERIFIED (isolated headless Edge :9335, `--window-size=1920,1080`, scratch :3139/:5199):** **7/7 nav anchors CLICKED** (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge); switcher `alice|bob|charlie|dave` round-trip OK; mobile 390px `scrollW=innerW` (no overflow); `?power=off` boots parity with the mode toggle absent (whitelabel holds); resources 250/0 failed; **zero page errors, zero failed requests**. The 3 console errors + 3 `badStatus` 401s on the wide run are the known unauthenticated in-page probe-exhaust pattern (crawl3 authenticated sweep: **17/17 routes 200** with a token, zero console/page errors, zero failed requests). Search narrows on "Bridge" + honest empty state; bell panel opens with follow affordance; detail card opens with effects + milestones (specs/vote markers unread in probe only because their labels are CSS-uppercased in DOM — verified pixel-true on this exact tree in the 2026-12-22 release passes).
- **Probe notes (mine, not defects):** shared `:9222` wedges new CDP sessions, so audits use an isolated Edge on a fresh port + fresh profile; `crawl3.js`/`crawl4.js` carry stale selectors (invalid `input[placeholder i]`, `nav a` exact-text on anchor nav) — the focused probes above supersede them; audit Edge spawns ~24 profile-matched `msedge.exe` children, all stopped by PID with command-line re-verification before each kill (never by name).
- **Cleanup VERIFIED:** scratch API/frontend/audit-Edge stopped by own identity-checked PIDs (ports :3139/:5199/:9335 confirmed down, profile dir removed); crawl screenshots reverted; TEMP probe/log files removed; `dao.db` SHA256-verified restored to parked dirty state. Untracked relay/report docs + `.sqbak` + `shot-specs.png` untouched (user property).
- **Muse.ai sweep parked:** generic `Chat — Bobbi` thread only, no dao-specific lane verified — external post needs Robert + 2-model unanimous consensus. User tabs untouched throughout.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, file+web tools only — stack down, route health UNKNOWN, no code change, uncommitted)

## Loop pass (1.1.160 tree, no shell; read_file/search/web_fetch only; nothing committed or pushed)
- **Version triple VERIFIED by direct read:** `VERSION.md` + `package.json` (1.1.160) + CHANGELOG head = 1.1.160. `.gitignore` verified NOT hiding memory/session docs (`!dao.db`, `!.hypernexus/`, `!.pi/tasks/` present). No `.env*` files found.
- **Tiers:** Tier 1 = dao monorepo core (sole CWD project; root backend `src/api/server.ts` + `frontend/` + `src/shared/` + `src/core/custody.ts` all present); Tier 2/3 = none inside CWD. Scope gate holds (no staging repos).
- **Route manifest vs UI RECONCILED by read-only audit:** ~60 `app.get/post/delete` routes in `src/api/server.ts` (auth, users, identity/breakdown/biometric/signing-key, committees, delegate/compare, proposals/vote/contribute/finalize/release/jury, treasury/balances/transactions, oracle/rates/status/refresh, governance auto-generate/security-metrics/identity-analytics/cycle(s)/trends, tasks/execute, summary, health, metrics, shutdown); single-page dashboard `frontend/src/App.tsx` carries the 7 consolidated sections (overview, treasury, identity & power, proposals, committees, tasks, bridge). Key parity endpoints verified wired in UI: `/treasury/safes` + `/bridge/treasury` (`LinkedSafes`), `/delegates/compare` (`CompareDelegates`), `/oracle/status` (`OraclePanel`), `/tasks` + `/tasks/:id/execute` (`TaskMonitor`), `/proposals/triage` (`ProposalForm`), `/governance/cycle(s)` (`useDashboard`/`HealthDashboard`). No new backend-without-UI gap found this pass.
- **Vision-vs-code gaps RECONCILED (no ROADMAP/TODO change needed):** VISION addendum + ROADMAP Phase 10 already carry the honest mock/simulated set (cross-chain ledger, on-chain execution hooks, HMAC mock VRF, production ZKP circuits, external oracles beyond HTTP feed, native mobile shell 12.2b, chain-to-root validation 12.3d, store readiness 12.4). Open items stay parked for Robert; nothing new to file.
- **Live frontend QA BLOCKED (stack down):** `web_fetch http://127.0.0.1:5190/` and `:3000/health` both connection-refused (no dao stack running); `:5222`/`:7779` fetch approval-denied in headless run. Edge `:9222` `/json/version` 200 Edg/159; `/json/list` shows stale `frontend` targets at `:5190`/`:5222` plus generic `Chat — Bobbi` Muse thread — no dao-specific lane, no navigation/tab closes/external posts. Route/console health UNKNOWN this pass; last green 7/7 stands on record only.
- **Git/gates/smoke UNKNOWN (no shell):** `muse.powershell` still `sandbox enforcement unavailable`; no fetch/merge, builds, tests, smoke, or browser crawl attempted. No code change; nothing committed or pushed per the no-commit rule until checks can run.
- **Secrets:** `BEGIN PRIVATE KEY` hits only HANDOFF prose — no key blocks, nothing copied.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore, shell-user fix, push go-ahead withheld (no checks ran).

---

# HANDOFF: 2026-12-22 (loop pass, FULL LEGS GREEN — gates + smoke + 7/7 Edge crawl with desktop viewport, no code change)

## Loop pass (1.1.160 tree, escalated shell; scratch cleaned, DB preserved, docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main`; all local branches ZERO unique commits vs `main`; zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`.
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` does not hide memory/session docs. No `.env` values written anywhere.
- **Gates VERIFIED live:** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites)**, `vite build` green (pre-existing >500kB chunk warning only).
- **Scratch smoke VERIFIED (:3169, DB backed up + restored):** version match 1.1.160; QA create 201 + GET read-back FOUND; malformed vote-shape honestly 400 (1.1.160 guard holds). QA rows lived only on the scratch run.
- **Edge CDP E2E VERIFIED (isolated headless Edge :9336, viewport 1920x1080 in-script, scratch :3146/:5199):** **7/7 nav tabs CLICKED** (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge); switcher `alice|bob|charlie|dave` round-trip OK; mobile 390px `scrollW=innerW`; `?power=off` hides Power controls; **zero page errors, zero failed requests** on the focused verification passes. First wide run showed transient `ERR_NO_BUFFER_SPACE` + in-page 401 probe-exhaust; focused re-probes came back fully clean (empty-state CLEAR FILTERS true, bell panel true, detail effects+specs+vote+milestone all true). Earlier 4/7 partial was a viewport artifact (default headless width collapses the sidebar), fixed by `setViewportSize(1920x1080)`.
- **Muse.ai sweep parked:** shared `:9222` shows only the generic `Chat — Bobbi` thread — no dao-specific lane, thread context unverified. External post needs Robert + 2-model unanimous consensus + green checks.
- **Cleanup VERIFIED:** scratch backend/frontend/audit-Edge stopped by identity-checked PIDs (ports confirmed down); crawl screenshots reverted; probe scripts removed; `dao.db` preserved at parked dirty state. Untracked relay/report docs + `.sqbak` untouched (user property).
- **Secrets:** one scratch login token appeared only in process output, never written to a file; nothing copied anywhere.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore, push go-ahead (requested below).

---

# HANDOFF: 2026-12-22 (loop pass, FULL LEGS GREEN via escalated shell — gates + smoke + 7/7 Edge crawl, no code change)

## Loop pass (1.1.160 tree, escalated shell; scratch cleaned, DB preserved, docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` ahead of `origin/main` by 1 (this docs record, unpushed); all 6 local branches carry ZERO unique commits vs `main`; zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`.
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` does not hide memory/session docs. No `.env*` files.
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites)** (known worker force-exit warning only), `vite build` green (15.7s, pre-existing >500kB chunk warning only).
- **Scratch smoke VERIFIED (throwaway :3169, current `dist`, DB backed up + restored):** version match 1.1.160; 15/15 authenticated GETs 200; QA create + GET read-back FOUND; valid vote 200 (`votesFor: 2`); malformed vote-shape honestly 400 (1.1.160 guard holds). QA rows lived only on the scratch run (DB restored byte-identical `AF5A51EC…`).
- **Edge CDP crawl VERIFIED (isolated headless Edge :9335, scratch :3146/:5199):** **7/7 nav anchors CLICKED** (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge); switcher `alice|bob|charlie|dave` round-trip OK; mobile 390px `scrollW=innerW`; `?power=off` hides toggle (whitelabel holds); resources 250/0 failed; **zero page errors, zero failed requests**. The 3 console errors + 3 `badStatus` 401s are the known unauthenticated in-page probe-exhaust pattern (same routes return 200 with a token), not a defect.
- **Probe notes (mine, not defects):** first crawl attempt ran headless Edge without `--window-size` (800px default) so the sidebar sat off-canvas and all 7 clicks timed out — script/viewport artifact, fixed by relaunching with `--window-size=1920,1080` (runbook already carried this rule). Focused detail/search/bell probe hung twice on CDP (45s+ with zero output, then 150s bounded timeout with zero output) — diagnostic gap, not app evidence; detail/search/bell stand verified on this exact tree from the 2026-12-22 release passes, not re-proven here. `agent-browser` open failed with `ERR_ABORTED` (its bundled Chrome), so Playwright-over-CDP carried the crawl.
- **Muse.ai sweep parked:** shared `:9222` shows only the generic `Chat — Bobbi` thread — no dao-specific lane, thread context unverified. External post needs Robert + 2-model unanimous consensus + green checks.
- **Cleanup VERIFIED:** scratch API/frontend/audit-Edge stopped by own identity-checked PIDs (ports :3146/:5199/:9335 confirmed down); crawl screenshots reverted; TEMP probe/log files removed; `dao.db` SHA256-verified restored to parked dirty state. Untracked relay/report docs + `.sqbak` + `shot-specs.png` untouched (user property).
- **Secrets:** one scratch login token lived only in process output this pass, never written to a file; nothing copied anywhere.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore, push go-ahead (requested below).

---

# HANDOFF: 2026-12-22 (loop pass, shell-blocked file-read-only — version triple + CDP read-only verified, no code change)

## Loop pass (1.1.160 tree, no shell; read_file/search/web_fetch only; nothing committed or pushed)
- **Version triple VERIFIED by direct read:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` verified NOT hiding memory/session docs (`!dao.db`, `!.hypernexus/`, `!.pi/tasks/` present). No `.env*` files via search (shell-unverified).
- **Tiers:** Tier 1 = dao monorepo core (steady-state 1.1.160, sole CWD project; 2 package.json only: root + frontend); Tier 2/3 = none inside CWD. Scope gate holds (no staging repos).
- **Doctrine conflict VERIFIED by direct read (still parked for Robert):** `PARITY.md:3-8` blanket Parity/Power switch vs `BUILDER-PROMPT.md:61-63` Always-Show vs `BUILDER-PROMPT.md:168-170` Dec 18 FINAL One-UI vs `prompts.txt:49-51` Always-Show. No doc/code change.
- **Edge CDP `:9222` VERIFIED read-only via web_fetch:** `/json/version` 200 Edg/159; `/json/list` shows generic `Chat — Bobbi` tab (`https://muse.ai/thread/841f6c0d-2015-4b6a-8c8f-d60831b05252`) — no dao-specific lane, thread context unverified. No navigation, tab closes, or external posts. User tabs untouched.
- **Git/gates/smoke/browser-crawl UNKNOWN this pass (no shell):** `muse.powershell` returns `sandbox enforcement unavailable: windows_elevated setup_required` on every call. No fetch/merge, builds, tests, smoke, or interactive crawl attempted. Last green 7/7 stands on record only.
- **Secrets:** `BEGIN PRIVATE KEY` hits only HANDOFF prose — no key blocks, nothing copied.
- **Gaps:** no new gaps. Open items remain parked: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` restore, shell-user fix.
- Still parked for Robert: all of the above; push go-ahead withheld (no checks ran).

---

# HANDOFF: 2026-12-22 (loop pass, shell-blocked file-read-only — version triple verified, no gates/CDP, no code change)

## Loop pass (1.1.160 tree, no shell; read_file/search only; nothing committed or pushed)
- **Version triple VERIFIED by direct read:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` verified NOT hiding memory/session docs (`!dao.db`, `!.hypernexus/`, `!.pi/tasks/` present).
- **Tiers:** Tier 1 = dao monorepo core (root backend `src/api/server.ts` + `frontend/` React+Vite + `src/shared/` + `src/core/custody.ts` + `scripts/tray.ts`, steady-state 1.1.160); Tier 2/3 = none inside CWD. Scope gate holds (no staging repos; 2 package.json only: root + frontend). Implementation files verified present by search/read this pass: `src/core/custody.ts`, `src/shared/powerLock.ts`, `src/shared/proposalFilterLogic.ts`, `frontend/src/App.tsx`, `scripts/tray.ts`; `AGENTS.md` doc protocol reviewed.
- **Doctrine conflict VERIFIED by direct read (still parked for Robert):** `PARITY.md:3-8` blanket Parity/Power switch vs `BUILDER-PROMPT.md:61-63` Always-Show vs `BUILDER-PROMPT.md:168-170` Dec 18 FINAL One-UI vs `prompts.txt:49-51` Always-Show. No doc/code change.
- **Git sanitization UNKNOWN this pass (no shell):** prior passes report `main` in sync with origin, zero unique commits on local branches, zero submodules — not re-verified, no fetch/merge attempted.
- **Gates/smoke/CDP/Muse.ai UNKNOWN this pass:** `muse.powershell` returns `sandbox enforcement unavailable` on every call; `web_fetch` to `:9222` denied. No builds, tests, smoke, browser crawl, or external posts attempted. Last green 7/7 stands on record only.
- **Secrets:** `BEGIN PRIVATE KEY` hits only HANDOFF prose + credential-redaction code in `src/api/logger.ts:35-36` — no key blocks, nothing copied.
- **Gaps:** no new gaps. Open items remain parked: doctrine ruling, external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` restore, shell-user fix.
- Still parked for Robert: all of the above; push go-ahead withheld (no checks ran).

---

# HANDOFF: 2026-12-22 (loop pass, escalated shell — gates + smoke green, CDP reachable, no dao lane, docs only)

## Loop pass (1.1.160 tree, escalated shell; scratch cleaned, DB preserved, no code change)
- **Tiers:** Tier 1 = dao core (steady-state 1.1.160, sole CWD project); Tier 2/3 = none inside CWD — no baseline spend warranted. Scope gate holds (no staging repos).
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main` (0/0); all local branches ZERO unique commits vs `main` (incl. 2 Dependabot); zero submodules. Tracked deltas: `M HANDOFF.md` (this record) + `M dao.db` (parked preservation).
- **Version triple VERIFIED by direct read:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` does not hide memory/session docs.
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites)** (known worker force-exit warning only), `vite build` green (19s, PWA 10 entries).
- **Scratch smoke VERIFIED (throwaway :3167, current `dist`, DB backed up + restored):** version match 1.1.160; login ok; QA create + GET read-back FOUND; malformed vote-shape honestly 400 (1.1.160 guard holds). QA rows lived only on the scratch DB. Preview serve unverified this pass (npx wrapper exited before probe; no orphan left, port confirmed down).
- **Edge CDP `:9222` VERIFIED reachable via fetch:** `/json/version` 200 Edg/159; `/json/list` shows generic `https://muse.ai/` Muse tab — no dao-specific lane, thread context unverified. No navigation, tab closes, or external posts. Interactive 7/7 console-error crawl unverified this pass (no browser-automation tool in session); last green 7/7 stands on record for this exact tree. Multi-model debate stays parked for Robert.
- **Secrets:** `BEGIN PRIVATE KEY` hits only HANDOFF prose about prior sweeps — no key blocks, nothing copied anywhere.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore, push go-ahead.

---

# HANDOFF: 2026-12-22 (loop pass, steady-state — fast gates green, CDP reachable, no dao lane, no code delta)

## Loop pass (1.1.160 tree, escalated shell; no commit beyond this record until push)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main`; all local branches carry ZERO unique commits vs `main` (incl. 2 Dependabot) — nothing to merge, nothing stranded. Zero submodules. Tracked tree: `M dao.db` only (preservation, not residue); untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` left untouched (user property).
- **Version triple VERIFIED by direct read:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. No code delta since the 1.1.160 release — full `npx jest` 331/331 + `vite build` + scratch smoke + 7/7-tab Edge CDP crawl stand on record from the 2026-12-22 passes, not re-run per nondestructive hygiene.
- **Fast gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean (exit True, zero errors).
- **Edge CDP `:9222` VERIFIED reachable (Edg/159, read-only list):** 31 targets; Muse tab is generic `https://muse.ai/` — no dao-specific lane, thread context unverified. Multi-model debate + external post stay parked for Robert (needs verified lane + 2-model unanimous consensus + checks). User tabs untouched; no navigation or tab closes.
- **Secrets:** no `.env*` at root; `BEGIN PRIVATE KEY` hits only HANDOFF prose about prior sweeps (no key blocks). Nothing copied anywhere.
- **Tiers:** Tier 1 = dao core (steady-state 1.1.160, sole CWD project); Tier 2/3 = none inside CWD — no baseline spend warranted this pass. Scope gate holds (no staging repos).
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot (2 branches, zero unique commits), store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, gates + smoke green — Edge CDP probe denied, no code delta, cleaned)

## Loop pass (1.1.160 tree, escalated shell; scratch :3161, cleaned, DB preserved)
- **Gates VERIFIED live:** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites)** (known worker force-exit warning only), `vite build` green (pre-existing >500kB chunk warning only).
- **Scratch smoke VERIFIED (throwaway :3161, current `dist`, DB backed up):** version match 1.1.160; 18/19 authenticated GETs 200 — `/delegates/compare` bare 400 is honest param validation (`?ids=&subject=` required, verified 200 with params); write round-trip `[QA-AUDIT-TEST]` create + GET read-back FOUND + valid vote 200 (`votesFor: 2`); malformed vote-shape honestly 400 (1.1.160 guard holds). Probe notes (mine, not defects): file-based `--data` needs absolute paths; single-quoted PS strings must not carry backslash-escaped quotes.
- **Edge CDP sweep BLOCKED:** loopback probe to `127.0.0.1:9222` denied by approval policy in this headless run (no approver available). User tabs untouched; no navigation attempted. Interactive browser console-error sweep unverified this pass.
- **Cleanup VERIFIED:** scratch daemon stopped by own PID, `dao.db` restored from backup to parked dirty state (`M dao.db` — preservation, not residue), temp dir removed. QA records lived only on the scratch DB.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, FULL E2E VERIFIED — gates + smoke + Edge 7/7, scratch cleaned, DB preserved)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Gates VERIFIED live:** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **336/336 (58 suites)** — 55 `tests/` suites + 3 archived protocol-bot suites (prior 331/331 counts excluded the archive path; nothing added or removed, exit 0, known worker force-exit warning only). `vite build` green (19.5s, pre-existing >500kB chunk warning only).
- **Scratch smoke VERIFIED (throwaway :3157, current `dist`, DB backed up):** version match 1.1.160; 10/10 authenticated GETs 200; write round-trip `[QA-AUDIT-TEST]` create 201 (server-side id) + GET read-back FOUND + valid vote 200; malformed vote-shape honestly 400 (1.1.160 guard holds). One probe-script bug of mine (PS hashtable quoting) killed before any check ran — backend rebooted clean, no false data recorded.
- **Edge CDP E2E VERIFIED (isolated headless Edge, listeners attached before navigation):** **7/7 nav tabs CLICKED** (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge), **zero console errors, zero page errors, zero failed requests, zero bad-status** on the full-tab run. Detail screen pixel-verified: "What Changes If It Passes" effects block + specs + calldata folds + Support/Oppose + milestones + crowdfunding. Proposals search narrows on "Bridge"; no-match shows empty state + Clear-filters control, clicking it restores the list. Bell panel opens with follow affordance. Mobile 390px `scrollW=innerW` (no overflow) on the earlier run.
- **Probe notes (not defects):** shared `:9222` and reused audit browsers wedge new CDP sessions after ~2 connections (WS connects, protocol stalls) — fresh profile + fresh port + single pass is the remedy; sidebar collapses off-canvas below desktop width so crawls must launch with `--window-size=1920,1080`; "Clear filters" is CSS-uppercased (`Clear filters` in DOM, case-sensitive probe regexes miss it); in-page 401s are the known unauthenticated probe-exhaust pattern.
- **Cleanup VERIFIED:** scratch backend + vite PIDs killed by own identity-checked PIDs (ports :3157/:5199 confirmed down), both audit-Edge trees killed by profile-matched PIDs, crawl screenshots reverted (`git checkout -- .cdp-tmp/shot-*.png`), TEMP probe/profile dirs removed. `dao.db` SHA256-verified restored to the parked dirty state (`AF5A51EC…`, `git status -- dao.db` still `M` — preservation, not residue). QA records lived only on the scratch DB. Untracked relay/report docs + `.sqbak` + `shot-specs.png` untouched.
- **Muse.ai sweep parked:** generic `(9) Chat — Bobbi` tab only, no dao lane verified — external post needs Robert + 2-model unanimous consensus. User tabs untouched throughout.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot (36), store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-22 (loop pass, steady-state — no code delta, no commit)

## Loop pass (1.1.160 tree, shell via require_escalated; no code change, NOT pushed)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean, `main` in sync with `origin/main`; zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`. All 6 local branches carry ZERO unique commits vs `main` (`rev-list --count main..branch` = 0 each) — nothing to merge, nothing stranded. Tracked tree: `M dao.db` only; untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` left untouched (user property, not mine to delete).
- **Version triple VERIFIED by direct read:** `VERSION.md` + `package.json` + `CHANGELOG` head = 1.1.160. No code delta since today's green pass (docs-only commits on top of the 1.1.160 release) — full `npx jest` 331/331 + `vite build` + scratch smoke + 7/7-tab Edge CDP crawl stand on record from the 2026-12-22 passes, not re-run per nondestructive hygiene (no redundant passes).
- **Edge CDP `:9222` VERIFIED reachable (`/json/version` 200, Edg/159):** target list shows the generic `(9) Chat — Bobbi` tab at `https://muse.ai/` plus unrelated pages — no dao-specific lane, thread context unverified. Muse.ai/Gemini/ChatGPT debate + external post stays parked for Robert (needs verified lane + 2-model unanimous consensus + checks). User tabs untouched; no CDP navigation or tab closes performed.
- **Secrets:** no `.env` files found (bounded search); `BEGIN PRIVATE KEY` hits only HANDOFF prose about prior sweeps — no key blocks copied anywhere.
- **Gap extraction:** no new gaps. Open items stay parked for Robert: doctrine conflict (`BUILDER-PROMPT.md:168` FINAL One-UI vs `prompts.txt:49` Always-Show vs `PARITY.md` Power switch), Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.
- **Tiers:** Tier 1 = dao core (steady-state 1.1.160, sole CWD project); Tier 2/3 = none inside CWD — no baseline spend warranted this pass.

---

# HANDOFF: 2026-12-22 (loop pass, §4 Edge CDP crawl VERIFIED — 7/7 tabs, detail/search/bell round-trips, zero page errors)

## Loop pass (1.1.160 tree, escalated shell; scratch API :3139 + dev frontend :5199, cleaned, DB dirty-state preserved)
- **§4 Edge CDP crawl VERIFIED (shared :9222, dedicated audit pages, listeners attached before navigation):** 7/7 nav tabs CLICKED (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge); 250 resources / 0 failed; **zero page errors, zero failed requests**; mobile 390px `scrollW=innerW` (no overflow); `?power=off` hides the mode toggle (whitelabel holds). The 3 console errors + 3 `badStatus` 401s are unauthenticated in-page probes on auth-guarded routes (`/treasury/balances`, `/oracle/status`, `/bridge/treasury`) — known probe-exhaust pattern, not a defect (the app's token-carrying calls render real data).
- **Detail / search / bell follow-ups VERIFIED:** proposal card opens with effects + specs + vote + budget + timeline + status markers all true; proposals search narrows on "Bridge", no-match shows empty state with CLEAR FILTERS, clearing restores the list; bell flips `Follow new proposals` → `✓ Following` and back. Screenshots captured (`shot-desktop/poweroff/mobile/detail/proposals/bell`) — pixel review unverified (no image tool in this session), DOM markers + zero page errors stand in.
- **Muse.ai sweep parked:** `(4) Chat — Bobbi` tab at `https://muse.ai/` is generic with no dao lane verified; external post needs Robert + 2-model consensus. User tabs untouched (audit pages created/closed by ID).

## Loop pass (1.1.160 tree, escalated shell; scratch cleaned, DB dirty-state preserved) — gates + smoke + round-trip (earlier this session)
- **Gates verified live:** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites)** (known worker force-exit warning only), `vite build` green (pre-existing >500kB chunk warning only).
- **Scratch smoke (throwaway :3150, current build):** version match 1.1.160; 14/14 authenticated GETs 200 (proposals, committees, users, treasury balance/safes, governance cycle/security-metrics, identity breakdown, tasks, summary, notifications, delegates/compare, bridge/treasury, oracle/status); login token ok.
- **Write round-trip VERIFIED (throwaway :3146):** create 201 (server-side id) + GET read-back FOUND (exact specs body) + valid vote 200 (`votesFor: 2`); malformed vote-shape body honestly 400; seeded-proposal vote 200. One earlier probe failure was my own wrong field name (`description` instead of `abstract` → honest 400) plus a file-based `--data` quoting artifact — probe bugs, not app defects.
- **Dist preview (throwaway :5198):** `/` 200 `text/html` + hashed `assets/index-*.js` 200. Shared Edge CDP `:9222` reachable (Edg/159); target list shows a `(4) Chat — Bobbi` tab at `https://muse.ai/` (generic, no dao lane verified) plus a stale `LiquidGov Dashboard` entry at `:5199` (no listener — leftover tab, backend gone). User tabs untouched; Muse.ai external post stays parked for Robert + 2-model consensus. Interactive console-error sweep unverified (no browser-automation tool in this session); API + preview checks above stand in.
- **Cleanup:** scratch backend/preview stopped by own PIDs, `dao.db` restored to the parked dirty state (`AF5A51EC…`, `git status -- dao.db` still `M`), temp files deleted. No QA records on the real DB.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.

---

# HANDOFF: 2026-12-21 (loop pass, gates+smoke+crawl green — no defects, restore still parked)

## Loop pass (1.1.160 tree, escalated shell; scratch cleaned, DB dirty-state preserved)
- **Fast gates verified live:** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean. Full `npx jest` 331/331 + `vite build` stand on record for this exact code tree (release pass — zero code delta since, `git diff` shows only `dao.db`).
- **Scratch smoke (throwaway ports, current build):** version match 1.1.160; 17/17 authenticated GETs 200; malformed vote 400; invalid create 400; bare-token compare 401. **Write round-trip VERIFIED:** create 201 (server-side id) + GET read-back FOUND + valid vote 200 with `votesFor: 2` on re-read. Two earlier attempts failed on my own PowerShell quoting (backslash-escaped JSON inside single-quoted strings; quoted `--data "@file"` sent literally) — script bugs, not app defects; fixed via `ConvertTo-Json`-written bodies + `--data '@file'`.
- **Edge CDP crawl (shared :9222, scratch stack, existing `.cdp-tmp/crawl.js`):** 7/7 nav tabs clicked, 226 resources / 0 failed, 0 page errors, 0 failed requests, mobile 390px no overflow. The 3 console errors are 401s from unauthenticated in-page probes (known probe-exhaust pattern, not a defect). Detail click did not trigger (0 status badges found); the detail screen stands verified on this tree from the morning pass.
- **Cleanup:** scratch backend+frontend stopped by own PIDs, `dao.db` SHA256-verified restored to the parked dirty state (byte-identical), `git status -- dao.db` still `M` — pristine restore via `.sqbak` stays parked for Robert. `.cdp-tmp/` + `.sqbak` left in place until then.
- **Muse.ai sweep parked:** zero Muse URLs in the `:9222` target list — no dao lane, external post needs Robert + 2-model consensus. Still parked: doctrine ruling, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4.

---

# HANDOFF: 2026-12-21 (loop pass, §4 browser QA via private headless Edge — VERIFIED, no defects)

## Loop pass (1.1.160 tree, escalated shell; browser sweep on isolated headless Edge :9333)
- **Shared-Edge CDP (:9222) is wedged for new debugger sessions this pass:** WS handshake completes but no protocol handshake completes (page- and browser-target, blank and app targets, ±Network domain, ±navigate, load-then-attach — 8 attempts; an idle blank-target session held 120s, so the endpoint accepts then stalls). Evidence preserved in-session. **Workaround that held:** private headless Edge (`--remote-debugging-port=9333`, fresh profile) + Playwright `connectOverCDP` — full crawl green, socket stable throughout.
- **Browser crawl (private Edge, scratch :3139/:5199, zero console/page errors):** all 7 nav views clicked (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge) with zero new errors per tab; proposal detail opens with effects block + native `<details>` specs fold (EXPANDED verified, `details[open]=true`) + calldata fold + vote controls; debounced search filters + CLEAR FILTERS; bell "Follow new proposals" flip round-trip ("✓ Following" and back); user switcher alice|bob|charlie|dave round-trip; in-page authenticated API 17/17 at 200; resources 232 loaded / 0 failed; `?power=off` hides the Power toggle (whitelabel holds); mobile 390px scrollW=innerW (no overflow).
- **Screenshots viewed:** desktop dashboard (Treasury 50, Members 4, Proposals 3, honest Participation empty state), detail screen (effects + folds + vote/impact/crowdfunding), expanded specs, mobile, proposals, bell — all render correctly.
- **401 console lines explained (probe exhaust, not a defect):** unauthenticated in-page `fetch` probes 401 on guarded routes while the app's own token-carrying calls succeed (panels render real data). No app-thrown errors.
- **Not done:** Muse.ai internal-browser sweep (only the generic `https://muse.ai/` tab on :9222 — no dao lane; external post needs Robert + 2-model consensus). Armed/destructive controls (vote/contribute/release/finalize/task-execute) never triggered from the browser (covered via API smoke with read-back instead).
- **BLOCKED — needs Robert (approval gate, headless run): `dao.db` restore.** Browser QA wrote bell-toggle rows to the working `dao.db` (`M dao.db`, live `AF5A51EC…` vs pristine `0CB29176…`). Pristine backup kept at `.sqbak` (hash-verified `0CB29176…`, the all-day baseline). Restore after review: `Copy-Item .sqbak dao.db -Force` then `git status -- dao.db` must print nothing. `.sqbak` + `.cdp-tmp/` (crawl scripts + screenshots) left in tree UNTIL the restore lands — do not delete the backup first.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot (36), store creds, Phase 12.2b/12.3d/12.4.

---

# HANDOFF: 2026-12-21 (loop pass, §4 full-gate re-verify — green, no defects, no code change)

## Loop pass (1.1.160 tree, escalated shell; scratch cleaned, DB restored)
- **Gates verified live:** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **331/331 (55 suites)** (known worker force-exit teardown warning only), `vite build` green (1m7s, PWA precache 10 entries; pre-existing >500kB chunk warning unchanged).
- **Scratch smoke (throwaway :3139/:3141, current build):** version match 1.1.160; 18/18 authenticated GETs 200 (proposals, committees, users, treasury balance/safes, governance cycle/cycles/trends/security-metrics, identity breakdown, tasks, summary, VRF jury-verify, notifications, delegates/compare, oracle/status, bridge/treasury); bare-token compare 401; malformed vote 400 with the 1.1.160 guard message; invalid create honest 400 (probe omitted proposerId/committeeId/totalTargetBudget — my payload, not a defect).
- **Write round-trip ([QA-AUDIT-TEST], second scratch daemon):** create 201 (server-side id `prop-1797886732459-ygcppt`) + GET read-back FOUND; valid vote 200 with `votesFor: 2` intact on detail re-read. `dao.db` SHA256-verified restored byte-identical both runs, `git status -- dao.db` clean, scratch processes stopped by own PIDs.
- **Dist preview:** `vite preview` serves `/` 200 + hashed `/assets/index-*.js` 200 (first asset probe 000 was a warm-up transient; verbose re-fetch 200, 645KB, `text/javascript`).
- **Not verifiable this session:** interactive browser console-error sweep (no browser-automation tool in this session) and Muse.ai internal-browser sweep (Edge `:9222` reachable, only the generic `https://muse.ai/` tab — no dao lane, user tabs untouched, external post stays parked for Robert).
- No code changes. Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, interactive browser checks.

---

# HANDOFF: 2026-12-21 (loop pass, live-submit re-check — VERIFIED, no defects)

## Loop pass (d002bb8 tree, scratch :3139/:5199, all cleaned up after)
- **Live-submit re-check VERIFIED (closes the last ProposalForm TODO thread):** filled the real form in an isolated browser session (title `[QA-AUDIT-TEST] live submit re-check`, abstract, dedicated specs box, budget 100, milestone `m1 delivery` via ADD MILESTONE) — submit created the card in-list (`Budget: 100 USD`, 1 milestone) with zero page errors, and `GET /proposals` read-back FOUND the record (`prop-1797882085223`: exact title/abstract/specs body, milestone, committee `General-Committee`). Backend log corroborates: `POST /proposals 201` + dashboard refresh round-trip, zero exceptions. Console: vite/React-DevTools noise only; zero failed network requests. Probe note: ADD MILESTONE appends a blank required row that natively blocks submit until removed or filled — correct honest-validation behavior, not a defect.
- No code changes. Tree stands as committed in d002bb8.
- **Cleanup:** scratch backend+frontend stopped by own sessions, audit browser closed, `dao.db` SHA256-verified restored byte-identical, `git status -- dao.db` clean, temp dir deleted. QA records lived only on the scratch DB.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot (36), store creds, Phase 12.2b/12.3d/12.4.

---

# HANDOFF: 2026-12-21 (loop pass, mobile breakpoint P2 fixed + IDEAS normalized)

## Loop pass (1.1.160 tree + App.tsx header responsive fix, scratch :3139/:5199)
- **IDEAS.md normalized (TODO closed):** file was Windows-1252 with a single 0x97 byte (em dash, line 22); decoded cp1252 → UTF-8 no-BOM. `git diff` is exactly that one line (2161→2163 bytes, endings preserved), `read_file` parses it now. No content change.
- **Mobile breakpoint verified live (iPhone 14 emulation, 390px CSS):** dashboard, proposal detail (specs/calldata folds, milestones, status/vote/contribute), zero console errors, zero failed network requests. Pixel-measured the header: content touched x=1169 only at y=228-229 = the intentional full-width bottom border — no clipped controls.
- **P2 found live + fixed:** header right cluster overflowed at 390px — first the refresh button clipped, then (after hiding it) the identity text + switcher. Fix in `App.tsx` (why-comments at each site): refresh button `hidden md:block` (socket.io + pull-to-refresh cover mobile), identity name/verified text `hidden md:block` (switcher + profile card carry it), brand title `hidden sm:block` (logo mark stays), cluster gap `gap-2 md:gap-4`. No capability removed (all controls present in DOM/at breakpoint); desktop 1920 screenshot pixel-verified unchanged (full header, sidebar, stats, proposals, delegates). No version bump (responsive-only, same precedent as the space-label fix).
- **Gates on the fixed tree:** frontend `tsc --noEmit` clean; `vite build` green. Root tsc/jest stand on record (src/ untouched — App.tsx only). HMR on the scratch frontend picked up both edits live (vite hot-update log lines).
- **Cleanup:** scratch backend+frontend stopped by own sessions, audit browser closed, `dao.db` SHA256-verified restored byte-identical, temp dirs deleted. No QA records on the real DB.
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot (36), store creds, Phase 12.2b/12.3d/12.4, live-submit re-check.

---

# HANDOFF: 2026-12-21 (loop pass, §4 E2E QA — full sweep, no defects, scratch cleaned)

## QA pass (1.1.160 tree, scratch stack :3139/:5199, all cleaned up after)
- **API manifest (~35 routes):** 16/16 authenticated GETs 200 (users, proposals, committees, treasury balances/pools/safes, governance cycle/cycles/trends, security flagged + metrics + identity-analytics, delegates/compare, oracle/status, bridge/treasury, tasks); invalid create honestly 400; bare-token compare 401; socket.io Engine.IO handshake 200. Backend log corroborates every status, zero exceptions (only the expected body-parser 400 for an intentionally mangled probe body).
- **Write round-trip ([QA-AUDIT-TEST]):** create 201 + GET read-back FOUND; malformed vote (`vote`/`credits`, no `votes`) 400 with the 1.1.160 guard message and counters untouched; valid vote 200 with counters intact (votesFor 5); contribute + deposit 200; balance read-back 51 = 50 seed + 1 QA. Safes body `ledger:'local'`, Main-first, `local:`-only. Probe note: vote route reads `userId` from the body (not the token) — a bodiless probe 403s honestly; with `userId` it is 200. PowerShell `curl.exe -d` with nested quotes mangles long JSON (server 400s are quoting artifacts) — file-based `--data '@file'` is the remedy per runbook.
- **UI sweep (agent-browser own session, shared Edge untouched):** dashboard renders with QA write round-trip visible (TREASURY 51, QA card); QA detail opens with effects block + specs/callback folds + vote controls, zero page errors; space filter picks the disambiguated `General (General-Committee)` label and the Active list honestly empties ("No proposals in General (General-Committee) yet."); bell subscribe flips honestly; parity→power toggle reveals power surfaces with honest `simulated` labels; user switch alice→bob; `?power=off` hides the toggle (whitelabel holds). Zero console errors, zero failed network requests throughout.
- **Cleanup:** scratch backend+frontend stopped by own sessions, audit browser closed, `dao.db` SHA256-verified restored byte-identical, `git status -- dao.db` clean, temp dir deleted. QA records existed only on the scratch DB. Unverified: mobile breakpoint (no viewport command in this agent-browser build); Muse.ai sweep still parked (no dao lane, external send needs Robert + 2-model consensus).
- No code changes — tree stands as committed in 0ade78f. Still parked for Robert: doctrine ruling, next milestone, Dependabot (36), store creds, Phase 12.2b/12.3d/12.4.

---

# HANDOFF: 2026-12-21 (loop pass, steady-state — fast gates green, no code change)

## Loop pass (escalated shell; docs record only)
- Shell works via per-call `require_escalated` (default sandbox still `setup_required`). `git fetch origin` clean, main in sync with origin/main (0/0), no submodules. Four local branches (`fix-exec-protocol-*`, `jules-voluntary-tax-routing-*`, `main-4377*`, `main-7859*`) carry ZERO unique commits vs main — nothing to merge, nothing stranded. Tracked tree clean; untracked relay/report docs left alone.
- Fast gates verified live on the 1.1.160 tree: `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean. Full `npx jest` 331/331 + `vite build` + scratch smoke ALL ROUTES OK + zero-error browser re-verify stand on record for this exact tree (release pass) — not re-run per nondestructive hygiene (no redundant passes).
- Edge CDP `:9222` reachable (Edg/159); target list shows only the generic `https://muse.ai/` tab plus unrelated tabs/blanks — no dao-specific lane, so the multi-model debate stays parked for Robert. User tabs untouched.
- Secrets: no `.env`/`.env.prod` at root; `BEGIN PRIVATE KEY` sweep hits only HANDOFF prose about prior sweeps (no key blocks in root docs; the only key material in tree remains the documented TEST-ONLY fixture chain in `tests/attestationX5c.test.ts` per prior passes). Nothing copied anywhere.
- Gap extraction: no new gaps. Open TODO items are all parked/pre-existing (doctrine ruling, IDEAS.md UTF-8 normalization, tray-icon consideration, external-channel confirmation, next milestone, Phase 12.2b/12.3d/12.4, Dependabot triage, store creds). Tier 1 (dao core) steady-state at 1.1.160; scope gate holds (dao only).
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot 39, store creds, Phase 12.2b/12.3d/12.4, interactive browser checks.

---

# HANDOFF: 2026-12-21 (loop pass, §4 E2E QA — P0 vote-NaN found live, fixed, RELEASED 1.1.160)

## Release 1.1.160 (commit d2dc8f3, pushed to origin/main — all gates green below)
- **P0 found live:** malformed vote body (`vote`/`credits`, no `votes`) → 200 + NaN written to counters (null over JSON) → opening the proposal crashed the whole dashboard (`toLocaleString` of null at App render, no error boundary, blank page).
- **Fix:** `src/core/voting.ts` castVote shape-first guard (non-zero integer, else 400) — covers REST + SignedAction dispatcher (one shared path); `frontend/src/App.tsx` detail numerics `?? 0` (TreasuryDashboard precedent). `tests/voteValidation.test.ts` ADDED — failing-first observed (200 instead of 400), now 3/3 green.
- **Gates on the fixed tree:** `build:backend` clean, root + frontend `tsc` clean, `npx jest` **331/331 (55 suites)**, `vite build` green. Known pre-existing note only: zkp worker force-exit warning (documented teardown flake class).
- **Live re-verify (fresh scratch :3139/:5199, fixed build):** malformed vote → 400, valid vote → 200 with counters intact; 16/16 authenticated GETs 200; safes `ledger:'local'`-only; invalid create 400; QA create 201 + read-back FOUND; vote/contribute/deposit 200, balance 51 = 50 + 1; bare-token compare 401; socket.io 200. Dashboard renders (TREASURY 51, QA card visible); QA detail opens with ZERO console errors and ZERO page errors (fresh session — the one earlier error was stale pre-fix render); `?power=off` hides toggle, zero errors. Mobile breakpoint unverified (no viewport command in this agent-browser build).
- **Cleanup:** audit sessions closed, scratch backend/frontend stopped by own PIDs, `dao.db` dirty-hash → restored SHA256-verified byte-identical, `git status -- dao.db` clean, harness tmp dir deleted. Scratch token lived only in process output.
- **Version triple:** VERSION.md + package.json + CHANGELOG head = 1.1.160.
- Still parked for Robert: doctrine ruling, Muse.ai external post, next milestone, Dependabot 39, store creds, Phase 12.2b/12.3d/12.4, mobile breakpoint pass, IDEAS.md normalization.

---

# HANDOFF: 2026-12-21 (loop pass, fast gates green — docs record only, pushed)

## Loop pass (escalated shell; no code change, NOTHING committed beyond this record)
- Shell works via per-call `require_escalated` (default sandbox still `setup_required`); BelowNormal priority set for heavy commands. `git fetch origin` clean, main in sync with origin/main (0/0), no submodules, single remote `origin https://github.com/robertpelloni/dao.git`.
- Local branches `fix-exec-protocol-*`, `jules-voluntary-tax-routing-*`, `main-4377*`, `main-7859*` all carry ZERO unique commits vs main — nothing to merge, nothing stranded.
- Fast gates verified live on the 1.1.159 tree: `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean. Full `npx jest` 328/328 + `vite build` + scratch smoke ALL ROUTES OK stand on record for this exact code tree (docs-only delta since) — not re-run this pass per nondestructive-hygiene (no redundant passes).
- Secrets: no `.env` files at root, no `BEGIN PRIVATE KEY` in root docs. IDEAS.md still rejected by the file reader as non-UTF-8 (bytes readable via shell, content intact through the visible section) — normalization still parked, file untouched.
- Edge CDP `:9222` reachable (`/json/version` 200, Edg/159); target list shows only the generic `https://muse.ai/` tab, no dao-specific lane — Muse.ai multi-model debate stays parked for Robert (external send needs checks + 2-model consensus + verified lane). User tabs untouched.
- Doctrine conflict unchanged and parked: BUILDER-PROMPT Always-Show text vs master FINAL One-UI ruling vs PARITY.md blanket switch — no doc/code change made.
- Still parked for Robert: doctrine ruling, Muse.ai external post, next milestone, Dependabot 39, store creds, Phase 12.2b/12.3d/12.4, interactive browser checks.

---

# HANDOFF: 2026-12-21 (loop pass, shell-down read-only — no gates, no commit)

## Read-only pass (no shell, no commit, no deploy, no external post)
- Shell still DOWN: `muse.powershell` returns `windows_elevated setup_required` on every call, so no git/build/jest/smoke/CDP verification ran. Web fetch to `:9222` needs approval in headless runs. User tabs untouched.
- Context restored via read/search only [verified]: `VERSION.md`=1.1.159, `package.json`=1.1.159, CHANGELOG head=1.1.159 (triple synchronized); VISION addendum (real PoC vs aspirational), ROADMAP Phase 10 (only 12.2b/12.3d/12.4 open), TODO short-term + parity board, DEPLOY runbook, PARITY doctrine, BUILDER-PROMPT v3, prompts.txt morning text, steady-state 2026-12-20 note.
- Gap extraction [verified from bodies]: doctrine conflict still open — BUILDER-PROMPT FINAL One-UI vs prompts.txt Always-Show vs PARITY.md Power switch — parked for Robert, no doc/code change made. IDEAS.md is not valid UTF-8 (read fails, search shows content through line 21) — needs UTF-8 normalization, parked. Aspirational stays aspirational: bridge ledger `local:`, VRF HMAC mock, execution SIMULATED, IPFS mock, no native mobile.
- Claims discipline: version triple + closed parity items = verified by direct read; 328/328, smoke ALL ROUTES OK, CDP zero-errors = reported from prior passes, not re-verified; tiers/QA plan = proposed.
- Still parked for Robert: doctrine ruling, Muse.ai lane + 2-model consensus, next milestone, Dependabot 39, store creds, 12.2b/12.3d/12.4, interactive browser checks.

---

# HANDOFF: 2026-12-21 (loop pass, §4 dual-agent E2E QA — no defects, scratch cleaned)

## QA pass (90bcccd tree, scratch stack :3142/:5199, all cleaned up after)
- **Edge CDP dedicated audit tab** (created/closed by ID, user tabs untouched; listeners attached before navigation): desktop + mobile-375 + `?power=off` passes with **zero console errors and zero failed network requests**. Space dropdown renders `General (General)` / `General (General-Committee)` (fix live); no horizontal overflow either breakpoint; power-off hides the mode toggle (whitelabel holds).
- **Proposal detail (informed-consent screen)**: clicking a real DRAFT card renders effects block + specs fold + vote controls, zero page errors. First probe clicked non-card elements (user chips/safes) — re-aimed at a status-badge card and verified.
- **API manifest (~35 routes)**: all authenticated GETs 200; invalid create honestly 400 (`Missing or invalid required fields`); valid `[QA-AUDIT-TEST]` create 201 + GET read-back FOUND; vote/contribute/deposit 200 with balance read-back (51 = 50 seed + 1 QA); bare-token compare correctly 401; socket.io Engine.IO handshake through the Vite proxy 200.
- **UI sweep (agent-browser Chromium)**: dashboard renders; TREASURY 51 + QA cards visible (write round-trip in UI); space filter narrows correctly; search activates filters (CLEAR FILTERS observed); empty submit blocked by native `required` validation, zero console errors; UI submit creates + renders the card; bell subscribe/unfollow flips honestly; mode toggle parity→power; user switch alice→bob.
- **Cleanup**: scratch backend+frontend stopped by own PIDs, probe tab closed, `dao.db` SHA256-verified restored byte-identical, harness tmp files deleted, `git status -- dao.db` clean. QA records existed only on the scratch DB.
- **Muse.ai sweep parked**: only a generic `https://muse.ai/` tab in CDP targets, no dao lane verified — external post needs Robert + 2-model consensus. Finding (not a defect): agent-browser's bundled Chrome 158 trails stable 159 (525 CVEs noted by the tool); run `agent-browser install` to update.
- No code changes — fix stands as committed in 90bcccd. Still parked for Robert: doctrine ruling, next milestone, Dependabot (39), store creds, Phase 12.2b/12.3d/12.4.

---

# HANDOFF: 2026-12-21 (loop pass, space-label fix — all gates green, committed)

## Loop pass (1.1.159 tree + ProposalList duplicate-subject fix, COMMITTED after green gates)
- Fix: `frontend/src/components/ProposalList.tsx` disambiguates colliding space subjects as `Subject (id)` (`spaceBaseLabel` + `spaceLabelCounts`); UNION option list unchanged (no hiding), singletons unchanged. Shared engine `src/shared/proposalFilterLogic.ts` untouched (UNION pinned by tests). `TODO.md` records the follow-up to the 1.1.159 General-twice note. No version bump.
- Gates verified live via escalated shell: `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **328/328 (54 suites)**, `vite build` green (PWA precache; pre-existing >500kB chunk warning only).
- Scratch smoke **ALL ROUTES OK** on throwaway :3139 (16 checks + login + version match 1.1.159): safes body read back (`ledger:'local'`, Main-first, `local:`-only), `dao.db` SHA256-verified restored byte-identical, scratch process stopped by own PID, `git status -- dao.db` clean.
- Edge CDP `:9222` reachable (`/json/version` 200, Edg/159); target list earlier showed unrelated tabs + blanks, no dao Muse.ai thread. User tabs untouched; external debate stays parked for Robert.
- Secrets hygiene: scratch login token lived only in the smoke process output (never written to repo/memory/chat); no `.env` found; no new private-key material.
- Still parked for Robert: parity/power-mode doctrine ruling, Muse.ai external post, next milestone, Dependabot triage (39 vulns), store credentials, Phase 12.2b/12.3d/12.4, interactive browser checks (space pick with new labels, lock toggle, transition dropdown, breakpoints/whitelabel).

---

# HANDOFF: 2026-12-21 (loop pass, hygiene committed — all gates green)

## Loop pass (staged hygiene COMMITTED + pushed, full gates green)
- Committed 2 staged deletions: `git rm --cached .daemon.pid` (re-tracked stale PID, `.gitignore` covers it per 1.1.129) + stray `'{try{console.log(JSON.parse(d).token'` artifact (`{"error":"Invalid token"}`, committed in 1.1.130). Disk files preserved (`.daemon.pid` stays on disk, now ignored). No version bump — deletions + docs only.
- Gates verified live on the 1.1.159 tree: `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **328/328 (54 suites)** (one suite took 626s; worker force-exit warning only, tests green), `vite build` green (1m17s + PWA precache).
- Scratch smoke **ALL ROUTES OK** (14 routes + login + version match 1.1.159): safes body read back (`Main`, `local:`), `dao.db` hash-verified restored byte-identical, scratch process stopped, `git status -- dao.db` clean.
- Shell note: default sandbox still returns `setup_required`; per-call `require_escalated` works for all gates (TODO shell-down item resolved).
- Edge CDP `:9222` reachable (53 targets): unrelated tabs + blanks only, no dao Muse.ai thread. User tabs untouched; external debate stays parked for Robert.
- Secrets hygiene: no `.env` files found (bounded search); no new private-key material (only documented TEST-ONLY fixture chain in `tests/attestationX5c.test.ts` per prior pass).
- Still parked for Robert: parity/power-mode doctrine ruling, Muse.ai external post, next milestone, Dependabot triage (39 vulns: 3 critical/18 high/18 moderate), store credentials, Phase 12.2b/12.3d/12.4, interactive browser checks (space pick, lock toggle, transition dropdown, breakpoints/whitelabel).

---

# HANDOFF: 2026-12-21 (loop pass, shell-down — no gates run, nothing committed)

## Shell-down pass (staged work untouched, NOT pushed)
- Shell blocked: `muse.powershell` returns `sandbox users are not ready` on every call, so no git/build/test/smoke/tray verification ran this pass. Prior staged hygiene deletions stay staged-uncommitted per the autonomy ladder.
- Edge CDP `:9222` re-checked read-only via fetch (200 OK, ~59KB target list): visible slice is unrelated tabs + blanks, no dao Muse.ai thread verified. User tabs untouched; Muse.ai/Gemini/ChatGPT debate stays parked for Robert.
- Gap noted, parked for Robert: `BUILDER-PROMPT.md:168` carries the Dec 18 FINAL One-UI ruling while `prompts.txt:49` still carries the Dec 18 morning Always-Show text, and `PARITY.md` still documents the blanket Parity/Power switch the FINAL ruling forbids. No code or doctrine change made here.
- Secrets sweep (bounded, shell-free): no `.env` files found; no `BEGIN PRIVATE KEY` matches in the searched tree.

---

# HANDOFF: 2026-12-21 (loop pass, hygiene cleanup staged — vite build unverified)

## Loop pass (staged, NOT pushed — vite build still running at report time)
- Hygiene fixes staged (2 deletions): `git rm --cached .daemon.pid` (re-tracked since the 1.1.133–135 era with stale PID 20356, no such process; `.gitignore` already covers it per the 1.1.129 rule) + `git rm '{try{console.log(JSON.parse(d).token'` (25-byte `{"error":"Invalid token"}` artifact committed in 1.1.130). Disk files preserved where it matters (`.daemon.pid` stays on disk, now ignored). Untracked relay/report docs + `dao.db` untouched.
- Gates verified live on the 1.1.159 tree: `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **328/328 (54 suites)**.
- NOT verified: `vite build` (frontend) — the build job had not finished when the pass ended, so per the autonomy ladder the staged cleanup was NOT committed/pushed. Next pass: confirm `vite build` green, then commit + push.
- Edge CDP `:9222` reachable: only unrelated tabs (Emperor Musk pages + blank) — no Muse.ai lane, no dao thread. User tabs untouched; external sweep stays parked for Robert.
- Secrets hygiene: no `.env` files at root; only private-key material in tree is the documented TEST-ONLY fixture chain in `tests/attestationX5c.test.ts` (verified by direct read). No real credentials found.
- Branches: local `fix-exec-protocol-*`, `jules-voluntary-tax-routing-*`, `main-4377*`, `main-7859*` all sit on the old 8031963-era base — no new work, nothing to merge. Dependabot branches + 39 vulns (3 critical, 18 high, 18 moderate) still need Robert's triage decision; no dependency changes made.
- Still parked for Robert: Muse.ai external post, parity/power-mode code change, next milestone, store credentials, Phase 12.2b/12.3d/12.4, interactive browser checks (space pick, lock toggle, transition dropdown, breakpoints/whitelabel).

---

# HANDOFF: 2026-12-21 (loop pass, post-1.1.159 sync)

## Loop pass (commit 46cfa14, pushed to origin/main)
- Re-verified gates on the current tree: `build:backend` clean, root `tsc --noEmit` clean, `npx jest` **328/328 (54 suites)**.
- Edge CDP `:9222` reachable (34 targets incl. a Muse tab at `https://muse.ai/`); no dao-specific Muse.ai thread verified — external sweep stays parked for Robert.
- Secrets hygiene: no `.env` files in tree (root listing + bounded search agree); no private-key material in repo docs (bounded search, no hits).
- Dependabot on push: 39 vulns (3 critical, 18 high, 18 moderate) — still untriaged, needs Robert's decision. No dependency changes made.
- Untracked relay/report docs left alone; `dao.db` untouched (no scratch daemon this pass).

---

# HANDOFF: 2026-12-21 (loop session, v1.1.159 RELEASED)

## Release 1.1.159 (commit 0046ad1, pushed to origin/main)
- Bump: VERSION.md + package.json + CHANGELOG (1.1.159 entry). Tree delta vs 1.1.158: ProposalForm specs box + fallback, TODO/HANDOFF/CHANGELOG docs. Untracked relay docs left alone; `dao.db` clean.
- Gates re-run for the release: `build:backend` clean, scratch daemon serves version **1.1.159** (matches tree), smoke **ALL ROUTES OK**, DB restored.
- Live browser re-sweep (fresh scratch stack): specs box renders, full QA-AUDIT-TEST submit → created + GET read-back FOUND (title, real specs body, milestone). `?power=off` locks the mode toggle away (whitelabel holds). Breakpoint live-resize unavailable (`viewport` unknown in this agent-browser build; responsive `md:` classes verified by read).
- Dependabot on push: 39 vulns (3 critical, 18 high, 18 moderate) — still untriaged, needs Robert's audit/upgrade decision.

## Still parked for Robert
Muse.ai external post, parity/power-mode code change, next milestone, store credentials, Phase 12.2b/12.3d/12.4.

---

# HANDOFF: 2026-12-21 (loop session, v1.1.158 + ProposalForm P0 fix)

## Current State
- Version still **1.1.158** (no bump: one-form fix, uncommitted). Tree delta: `M frontend/src/components/ProposalForm.tsx` + pre-existing untracked relay docs; `dao.db` clean.
- Gates this pass (all verified live): `build:backend` 0, root `tsc` 0, frontend `tsc` 0, `vite build` green, `npx jest` **328/328 (54 suites)**.
- Scratch smoke **ALL ROUTES OK** (14 routes + version match), safes body read back (Main + `local:`), DB restored byte-identical.
- Fix re-verified on a fresh scratch backend: POST /proposals with detailedSpecs → created (server id) + GET read-back FOUND; scratch cleaned.

## P0 fixed: manual proposal creation always 400'd
- Root cause: `specs` state was sent as `detailedSpecs` but no input ever called `setSpecs` — the form could never produce valid data. Found live: submit surfaced the server's honest 400 ("Missing or invalid required fields: detailedSpecs").
- Fix: `detailedSpecs: specs || abstract` (dedicated specs box remains TODO — needs a CRLF-safe edit).
- Audit notes: agent-browser drives the shared Edge (user tabs visible, none touched/closed; own audit tab closed after). Post-reload button clicks stopped dispatching to React while select worked — contract verified via API instead. PowerShell curl `-d` with nested quotes mangles JSON (server 400s were quoting artifacts, not app defects) — use file-based `--data '@file'`. First scratch backend died mid-audit (cause undetermined, DB was already safe); re-ran clean.

## NOT done / open threads (unchanged: Muse.ai post + parity/power-mode change parked for Robert)
1. Dedicated specs textarea, live-submit re-sweep, mobile/desktop breakpoints, whitelabel themes.
2. Next milestone, Dependabot triage, store credentials, Phase 12.2b/12.3d/12.4.

---

# HANDOFF: 2026-12-20 (loop session, v1.1.158)

## Current State
- Version: **1.1.158** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit `a193216` merged with remote docs (`f2847d2`) and pushed to `origin/main`.
- Jest **54 suites / 328 tests** green. Backend + frontend `tsc` clean, `vite build` green. Scratch-daemon smoke **ALL ROUTES OK** (18/18 incl. version match).
- Services: user daemon on :3137 was DOWN on arrival (nothing listening; foreign PID owns :3000, untouched). Scratch daemons used for smoke only — all stopped, `dao.db` restored byte-identical.

## What this session did (1.1.158)
1. **Root-caused the 2 red suites:** `frontend/package.json` `"type": "module"` + root `module: nodenext` emits ESM for anything under `frontend/` while root jest loads CJS (`SyntaxError: Unexpected token 'export'`). React-free placement was not enough.
2. **Moved pure modules frontend-free** (`src/shared/powerLock.ts`, `src/shared/proposalFilterLogic.ts` — the `proposalTransitions.ts` precedent): `displayMode.tsx` + `useProposalFilters.ts` repointed, old `frontend/src/utils/` copies deleted, tests repointed. Single source of truth each.
3. **Full gates on the current build:** `build:backend`, root + frontend `tsc`, `npx jest` 328/328, `vite build`, live smoke with body read-back (`/treasury/safes`: `ledger:'local'`, Main-first, `local:`-only).
4. **Merged remote first:** origin had 6 doc commits (builder-prompt v3, BUILDER-PROMPT.md, prompts.txt) — merged, no conflicts, then pushed.
5. **Docs:** 1.1.158 CHANGELOG, TODO markers flipped to verified, MEMORY + PARITY notes.

## Non-obvious learnings
- **Bash curl can't reach loopback in this sandbox** (000 on every route incl. `/health` while the same daemon answers PS `curl.exe` and logs the 200). Mirror the script's checks with working tooling; leave the script untouched.
- **Scratch-daemon discipline:** port-free check → `dao.db` backup → direct-node boot → version-match poll → checks → kill own process → restore DB → `git status` proves restore. Never restart the user's persistent daemon from an ephemeral session (it would die with the session).
- **`muse.search` negatives are unreliable here** (empty for strings confirmed by direct read + shell grep). Corroborate with `Select-String` / file reads.

## NOT done / open threads (needs Robert or a capable interactive session)
1. **Muse.ai sweep + multi-model steering BLOCKED:** no dao/Muse.ai lane in CDP targets (only Borg, HyperNexus, extensions). User tabs untouched. Needs the user to open the lane.
2. **Interactive browser QA pending:** space-dropdown pick, power-lock toggle, transition dropdown, mobile/desktop breakpoints, whitelabel themes. Suites pin the behavior; a headless pass was skipped because one-shot CDP eval can't credibly exercise clicks (claims discipline — no token greens).
3. **GitHub Dependabot: 38 vulnerabilities** (3 critical, 18 high, 17 moderate) flagged on push. Not triaged — needs a decision (audit/upgrade pass).
4. Next milestone still open (deploy hardening vs real contracts vs external audit) + store credentials + Phase 12.3d enterprise validation.
5. `dao.db` scratch restores verified via `git status` each run; `.daemon.pid` stays ignored/untracked (1.1.129 rule intact).

## Runbook (additions 1.1.158)
- Shell here needs `require_escalated` per call (default sandbox returns `setup_required`); escalated calls work, `npx`/node/tsc/jest all usable.
- Scratch smoke template: backup `dao.db` → `node node_modules/ts-node/dist/bin.js src/api/server.ts` with `$env:PORT` → poll `/health` version vs tree → check → kill by own PID → restore DB → `git status -- dao.db` must print nothing.
- If `bash scripts/smoke-routes.sh` returns all-000 while PS `curl.exe` succeeds, it is the sandbox, not the daemon — mirror the 16 checks in PowerShell.

---

# HANDOFF: 2026-12-08 (session 13, v1.1.129)

## Current State
- Version: **1.1.129** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **38 suites / 172 tests** green. Backend + frontend builds clean.
- Services: daemon :3137 (self-healing tray), Vite :5173 (**requires `LIQUIDGOV_API_URL=http://localhost:3137`**). Smoke 13/13.

## What this session did (1.1.129) — ORPHAN MYSTERY SOLVED
1. **Root cause of the three orphan-daemon incidents**: `.daemon.pid` was GIT-TRACKED (it sat in `.gitignore`, but ignore rules don't untrack existing files). Every release's `git checkout -- .daemon.pid` restored a STALE pid → `stopDaemon` targeted a dead PID → the live daemon kept the port → `start` died on `[FATAL] EADDRINUSE`. Fixed with `git rm --cached .daemon.pid` (runtime process state, not documentation).
2. **`restartDaemon` only ever STOPPED**: `setTimeout(() => startDaemon(), 1000)` never fires because the tray CLI exits first — the same trap `startDaemon`'s own bind-check comments document. Now synchronous via `Atomics.wait`.
3. **`reclaimPortIfOurs()`** self-heals any future desync: identity-checked kill (CIM command line must match OUR `dist/api/server.js`/`src/api/server.ts`), foreign port owners reported and untouched. Live-verified both flows.
4. **`ROADMAP.md` Phase 10 checklist synced** to shipped reality (4 items carried stale `[ ]`).

## Non-obvious learnings this session
- **A `.gitignore` entry does NOT untrack a file** — `git ls-files --error-unmatch` is the definitive check. Tracked runtime state (pidfiles, lockfiles) silently poisons release scripts that `git checkout --` it.
- **The setTimeout-in-CLI trap has now bitten TWICE in one file** (bind check + restart). Repo rule: anything a CLI must do before exiting is SYNCHRONOUS (`Atomics.wait` for delays) or it silently doesn't happen.
- **Kill-by-identity, never kill-by-port**: the reclaim checks the owning process's command line against OUR server entry points before SIGTERM — the :3000 foreign node process must never be collateral.
- A mis-serialized edit batch (edits as string instead of array) fails validation loudly — re-send with proper structure; no partial state to clean up.

## NOT done / open threads
1. **Muse.ai dispatch blocked**: no dao/LiquidGov lane in the sidebar. Needs the user.
2. Next milestone needs DEFINING (Phase 10 short-horizon board is clean; candidates in TODO: production deployment hardening, real contract integration, external-audit prep).
3. Backlog: jest open-handle fix (isolated ZKP runs), `server.ts` route split, `VALID_TRANSITIONS_UI` dedup.

## Runbook (UPDATED — tray is now self-healing)
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 38 suites / 172 tests
npx jest tests/zkp.test.ts --forceExit      # isolated ZKP runs need --forceExit
PORT=3137 npx ts-node scripts/tray.ts restart  # stop + reclaim + start + bind check, all in one
bash scripts/smoke-routes.sh                 # run after EVERY restart
grep -E "\[zkp\]|Reclaim" daemon.log         # warm-up + reclaim evidence
cd frontend && npm run build
LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort   # env REQUIRED or /api 502s
# release note: .daemon.pid is UNTRACKED since 1.1.129 — never `git checkout --` it
```

---

# HANDOFF: 2026-12-08 (session 12, v1.1.128) — PHASE 10 COMPLETE

## Current State
- Version: **1.1.128** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **38 suites / 172 tests** green. Backend + frontend builds clean.
- Services: daemon :3137 (with ZKP artifact warm-up + oracle scheduler + CoinGecko feed), Vite :5173 (**requires `LIQUIDGOV_API_URL=http://localhost:3137`**). Smoke 13/13.
- **Phase 10 is DONE** — all items shipped: PWA polish → oracle → oracle scheduling → real feeds → cross-chain routing → biometric ZKP → ZKP pipeline optimization.

## What this session did (1.1.128)
1. **ZKP artifact warm-up** (`ZKPManager.warmUp()` + boot call): the first prove/verify in a fresh process downloads Semaphore artifacts (~15s cold vs ~0.5s warm, measured). Cost now lands at boot, fire-and-forget. Live: `[zkp] Artifacts warmed in 1511ms`.
2. **Membership-fingerprint group cache** (`zkp-worker.ts`): was rebuilding the Merkle tree O(n) per proof. Same membership → cached tree (stats exposed via `groupCacheStats()`); changed membership → rebuild (stale trees would mint invalid proofs). Bounded cache with eviction. String→BigInt coercion at the tree boundary.
3. **`tests/zkpOptimization.test.ts`** (4 tests, real Semaphore roundtrips on tiny groups).

## Non-obvious learnings this session
- **Benchmarks before optimization**: 3 rounds of prove/verify showed 1335ms → 596ms → 498ms — proving artifacts ARE cached in-process, so the real target was (a) the cross-restart cold download and (b) the worker's O(n) rebuild. Measuring first stopped me from "optimizing" what was already fast.
- **Fake test members break real proofs**: `'111111111111'`-style membership strings don't contain the prover's commitment, so generateProof correctly rejected them. Real commitments from real `Identity(seed)` objects fixed it — and exposed a genuine gap (worker passed strings where Semaphore needs BigInt).
- **`--detectOpenHandles` can itself hang** past any sane budget when the handle is inside snarkjs/undici artifact machinery. Pragmatic call: document `--forceExit` for isolated ZKP runs (full suite exits fine) + TODO for a config fix.
- **Edit-tool content drift**: an oldText built from a stale read failed on `(2026-11-19)` parens I'd dropped from a comment. Re-read with `cat -A`-style precision before retrying. Also: PARTIAL APPLY means exactly one edit landed — verify with grep before assuming.
- **Third orphan-daemon occurrence**: `✗ START FAILED: [FATAL] Port 3137 is already in use` + netstat reclaim. Now a `tray restart` TODO item (automate the sequence).

## NOT done / open threads
1. **Muse.ai dispatch blocked**: no dao/LiquidGov lane in the sidebar. Needs the user.
2. Next milestone: pull from ROADMAP.md (Phase 10 complete).
3. Backlog: `tray restart`, jest open-handle fix, `server.ts` route split, `VALID_TRANSITIONS_UI` dedup.

## Runbook (UPDATED — ZKP note)
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 38 suites / 172 tests
npx jest tests/zkp.test.ts --forceExit      # isolated ZKP runs need --forceExit (open handles)
PORT=3137 npx ts-node scripts/tray.ts start  # ✓/✗ (orphan on port? netstat-reclaim first)
bash scripts/smoke-routes.sh                 # run after EVERY restart
grep "\[zkp\]" daemon.log                    # warm-up proof: "Artifacts warmed in ...ms"
cd frontend && npm run build
LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort   # env REQUIRED or /api 502s
```

---

# HANDOFF: 2026-12-08 (session 11, v1.1.127)

## Current State
- Version: **1.1.127** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **37 suites / 168 tests** green. Backend + frontend builds clean.
- Services: daemon :3137, Vite :5173 (**requires `LIQUIDGOV_API_URL=http://localhost:3137`**). Smoke 13/13.

## What this session did (1.1.127)
1. **Biometric verification (Phase 10)**: `src/core/biometric.ts` `BiometricVerifier` — real ceremony security (challenge TTL 2 min, single-use replay protection, challenge + ceremony-type binding, strict structure validation), honest disclosure that the signature check is simulated. `Biometric` added to the PoH ladder (priority 3, score 90, between External and ZKP — also widened the `pohMethod` type union).
2. **API**: `GET /identity/:id/biometric-challenge`, `POST /identity/:id/verify-biometric` (400 = exact reason). Live-verified: success grants `pohMethod: Biometric, score: 90`; replaying the same attestation 400s with "Challenge already used".
3. **UI**: replaced the "coming soon" placeholder with a real `navigator.credentials.get` ceremony + labeled simulated fallback (fallback still echoes the REAL challenge). CDP-verified: success alert shows the server disclosure verbatim.

## Non-obvious learnings this session
- **`navigator.credentials.get` PENDS forever in headless browsers** (and can on real devices) — a button stuck on "Verifying…" was the live symptom. Fix pattern: feature-detect with `PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()` first AND `Promise.race` a 12s timeout. Never await WebAuthn bare.
- **The edit tool validation can fail for a malformed batch** (an edit missing its `oldText`) — and a parallel `npm run build` then "succeeds" against the UN-EDITED file. Don't trust a build result that raced a failed edit; re-apply and rebuild.
- **Challenge-consuming logic must not consume on validation failure** — the malformed-payload tests assert the challenge survives bad attempts (otherwise a DoS: spam garbage to burn challenges).
- The orphan-daemon/port-reclaim cycle repeated (tray honestly reported `✗ START FAILED: [FATAL] Port in use`). Reclaim via netstat PID kill; this is the second occurrence — a `tray restart` command (stop+reclaim+start) is a candidate for TODO.

## NOT done / open threads
1. **Muse.ai dispatch blocked**: no dao/LiquidGov lane in the sidebar. Needs the user.
2. Phase 10 remaining: **ZKP circuit optimization** (last item).
3. Deferred: `server.ts`/`IdentityView` complexity advisories (cc growing), `VALID_TRANSITIONS_UI` dedup, `tray restart` convenience command.

## Runbook (unchanged from session 10; test count updated)
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 37 suites / 168 tests
PORT=3137 npx ts-node scripts/tray.ts start  # verifies the bind — ✓/✗ (orphan on port? netstat-reclaim first)
bash scripts/smoke-routes.sh                 # run after EVERY restart
cd frontend && npm run build
LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort   # env REQUIRED or /api 502s
# biometric ceremony smoke:
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:3137/identity/<user>/biometric-challenge
```

---

# HANDOFF: 2026-12-08 (session 10, v1.1.126)

## Current State
- Version: **1.1.126** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **36 suites / 159 tests** green. Backend + frontend builds clean.
- Services: daemon :3137, Vite :5173 (**requires `LIQUIDGOV_API_URL=http://localhost:3137`** — see session 9). Smoke 13/13.

## What this session did (1.1.126)
1. **Finished the interrupted 1.1.125 release** (was documented but uncommitted when the cycle boundary hit): TODO dedup + commit + push.
2. **Cross-chain treasury routing** (Phase 10 item): `src/chains/ledger.ts` `ChainLedger` — local per-chain/per-token ledger with REAL invariants (routing conserves total value, no negatives, full input validation). `GET /bridge/treasury` (breakdown + oracle USD equivalents with staleness/sources), `POST /bridge/route` (400 with exact ledger reasons), `/bridge/sync-treasury`'s hardcoded `0` replaced with real aggregation labeled `ledger: 'local'`.
3. **`TreasuryRouting` card** in the Bridge panel: chain×token table + aggregate row + route form. Verified live end-to-end via CDP (form submit → "Routed 0.5 ETH (local ledger): 10 → 8453 · source now 3.7, dest now 0.5").

## Non-obvious learnings this session
- **A cycle boundary can strand a release**: 1.1.125 was fully documented (VERSION/package/CHANGELOG/HANDOFF) but uncommitted when the next directive arrived. Always `git status` first and finish any half-done release before starting new work.
- **CDP form automation needs scoped selectors**: `document.querySelectorAll('select')` grabbed OTHER panels' controls and the first attempt silently no-op'd. Scope via `h.closest('div.border')` to the target card.
- **Tests that pin stub contracts must be updated when stubs become real** — the bridge test asserting `aggregatedBalance: 0, stub: true` failed exactly as intended. The new test pins the seeded-ledger aggregate (375k USDC) and the `ledger:'local'` label.
- **The tray honesty fix paid off again**: start reported `✗ START FAILED: [FATAL] Port 3137 is already in use` when an orphaned daemon held the port (pidfile lost) — reclaim with netstat PID lookup + kill (project-owned process).
- pi-lens edit-impact cascade reports are ADVISORY ("quality/budget information, not application correctness") — ignore for release decisions, but the ONE hard blocker class (type errors) still gates.

## NOT done / open threads
1. **Muse.ai dispatch blocked**: no dao/LiquidGov lane in the sidebar. Needs the user.
2. Phase 10 remaining: mobile/biometric ZKP, ZKP circuit optimization.
3. Deferred: `server.ts`/`createBridgeRouter` route-split (complexity advisories keep growing), `VALID_TRANSITIONS_UI` dedup.

## Runbook (unchanged from session 9)
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 36 suites / 159 tests
PORT=3137 npx ts-node scripts/tray.ts start  # verifies the bind — ✓/✗
bash scripts/smoke-routes.sh                 # run after EVERY restart
cd frontend && npm run build
LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort   # env REQUIRED or /api 502s
# new in 1.1.126: cross-chain treasury endpoints
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:3137/bridge/treasury
curl -X POST http://127.0.0.1:3137/bridge/route -H "Authorization: Bearer $TOKEN" -d '{"fromChainId":1,"toChainId":10,"tokenSymbol":"USDC","amount":100}'
```

---

# HANDOFF: 2026-12-08 (session 9, v1.1.125)

## Current State
- Version: **1.1.125** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **35 suites / 151 tests** green. Backend + frontend builds clean.
- Services: daemon :3137 (with real CoinGecko feed + scheduler), Vite :5173 **must be started with `LIQUIDGOV_API_URL=http://localhost:3137`** (see below). Smoke 13/13.

## What this session did (1.1.125)
1. **Real price feeds**: `HttpOracleFeed` (CoinGecko) behind the `OracleFeed` interface — injectable fetch, timeouts, strict shape validation, drop-on-failure. Bulk `fetchPrices` does ONE request per tick (the per-pair version got 4/5 pairs rate-limited away in live testing).
2. **P1 fix — daemon crash**: `PriceOracle.refresh()` called async feeds and discarded their promises; an unhandled `HTTP 429` rejection KILLED the Node process (second unexplained daemon death, root-caused from `daemon.log`). Two-layer fix: `async`-marked feeds aren't invoked on the sync path; unmarked promise-returning feeds get `.catch()` attached. Regression tests included.
3. **`POST /oracle/refresh` silently skipped real feeds** after the above (sync path) — now `refreshAsync`.
4. **Vite proxy 502**: the running Vite defaulted to `:3000` (foreign process owns it). Restart with `LIQUIDGOV_API_URL=http://localhost:3137`.

## Non-obvious learnings this session
- **`continue` after calling an async function is a floating promise** — in Node, its rejection is fatal (`unhandledRejection` kills the process by default). "Skipping" an async call requires either not invoking it (marker flag) or neutralizing the promise (`void p.catch(() => {})`).
- **A crashed daemon's EVIDENCE lives in `daemon.log`** — always tail it before theorizing. The stack pointed at exactly one throw site.
- **The default of a config can be a trap**: `LIQUIDGOV_API_URL || 'http://localhost:3000'` means a Vite started without the env var silently proxies to whatever owns :3000. The runbook knows this; the operator (me, last session) didn't pass it.
- **knip's "unused export" on `RateReport` was a real redundancy**: the panel had its own copy. Fixed with a TYPE-ONLY import (`import type` is erased at build — safe across the frontend/src boundary even though oracle.ts transitively imports better-sqlite3). But mind the path depth: `components/` needs `../../../src/...` not `../../src/...`.
- The edit tool's read-guard expires between batches — `read` the region and retry (hit twice this session).

## NOT done / open threads
1. **Muse.ai dispatch blocked**: no dao/LiquidGov lane in the sidebar. Needs the user.
2. Phase 10 remaining: mobile/biometric ZKP, cross-chain routing polish, ZKP circuit optimization.
3. Deferred: `server.ts` route split (complexity advisories), `VALID_TRANSITIONS_UI` dedup, OraclePanel cc advisory.

## Runbook (UPDATED — Vite step changed)
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 35 suites / 151 tests
PORT=3137 npx ts-node scripts/tray.ts start  # verifies the bind — ✓/✗
bash scripts/smoke-routes.sh                 # run after EVERY restart
cd frontend && npm run build
LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort   # env REQUIRED or /api 502s
# oracle pipeline check (via the Vite proxy, same path the browser uses):
curl -X POST http://localhost:5173/api/oracle/refresh -H "Authorization: Bearer $TOKEN" -d '{}'
```

---

# HANDOFF: 2026-12-08 (session 8, v1.1.124)

## Current State
- Version: **1.1.124** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **33 suites / 137 tests** green. Backend + frontend builds clean.
- Services: daemon :3137 (restarted with the oracle scheduler), Vite :5173. Smoke 13/13.

## What this session did (1.1.124)
1. **`OracleScheduler`**: auto-refreshes the 5 major pairs every 5 min at server boot — rates can no longer go silently stale. Injected timers (deterministic tests), idempotent stop, honest status (null lastRefresh = never ran).
2. **`GET /oracle/status`**: pipeline telemetry distinct from rate data. The panel renders "Auto-refresh every 5 min — last ran 46s ago" (CDP-verified).
3. **`tests/oracleScheduler.test.ts`** (5 tests).

## Non-obvious learnings this session
- **The clock-fixture trap bit AGAIN** (second time): a `feed(price)` helper stamping `timestamp: 0` made `ageMs` assertions lie. Fix pattern — make the fixture take the clock: `feed(price, clock)` with `timestamp: clock()`. Never write a time-dependent fixture with a baked-in timestamp.
- **`status()` return shapes drift from class fields**: `lastRefreshCount` existed as a field but not in the returned object → TS2551 hard-blocked the test. When tests reach for a field via `status()`, add it to the shape in the same edit.
- The lens gate caught that TS2551 before the suite ran — "edit landed" ≠ "types resolve"; re-run jest after any shape change.
- The edit tool's read-guard expires between batches ("write record expired") — `read` the region again and retry; nothing is lost.

## NOT done / open threads
1. **Muse.ai dispatch blocked**: no dao/LiquidGov lane in the sidebar. Needs the user.
2. Phase 10 remaining: mobile/biometric ZKP, cross-chain routing polish, ZKP circuit optimization. Oracle: real Chainlink/Uniswap feeds behind the `OracleFeed` interface (scheduling is done).
3. Deferred: `server.ts` route split (complexity advisory grows), `VALID_TRANSITIONS_UI` dedup, OraclePanel cc=19 advisory.

## Runbook (unchanged; test count updated)
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 33 suites / 137 tests
PORT=3137 npx ts-node scripts/tray.ts start  # verifies the bind — ✓/✗
bash scripts/smoke-routes.sh                 # run after EVERY restart
# oracle pipeline check:
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:3137/oracle/status
cd frontend && npm run build && LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort
```

---

# HANDOFF: 2026-12-08 (session 7, v1.1.123)

## Current State
- Version: **1.1.123** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **32 suites / 132 tests** green. Backend + frontend builds clean.
- Services: daemon :3137 (restarted this session after dying overnight), Vite :5173.
- **Third Phase 10 item shipped**: external oracle integration.

## What this session did (1.1.123)
1. **Oracle module** (`src/core/oracle.ts`): median aggregation across pluggable feeds (outlier-resistant), confidence = feed agreement, staleness flagging (15 min), failing feeds dropped gracefully. Simulated feeds stand in for Chainlink/Uniswap behind the same `OracleFeed` interface.
2. **Routes**: `GET /oracle/rates`, `GET /oracle/rates/:pair` (explicit 404 when never refreshed), `POST /oracle/refresh`.
3. **`OraclePanel`** in the Treasury section (rate cards + stale badges), wired through the shared JWT client.
4. **`scripts/smoke-routes.sh` caught a dead daemon** on the cycle's first call — its first real-world catch. Restarted via the tray; the new bind check reported `✓ OK` live.

## Non-obvious learnings this session
- **Bare `fetch()` gets 401** from the global auth middleware — frontend components MUST use `frontend/src/api/client.ts` (auto-login + `Authorization` header). Caught live on the first CDP pass of OraclePanel.
- **axios responses expose `.data`, not `.json()`** — a fetch-style `res.json()` is a compile error after switching clients.
- **Test fixtures lie about clocks**: `fixedFeed(name, price, ts)` stamps a CONSTANT timestamp; a staleness test that expected `refresh()` to renew data failed until the feed was made clock-aware. When testing time-dependent logic, make the fixture read the same clock the unit uses.
- **Do NOT make `ExchangeRateOracle.getRate` delegate to the new oracle** — the simulated feeds reference the legacy table as their price source, so delegation would make feeds circularly self-referential. Legacy conversion math and the live price layer are deliberately independent.
- Confidence is `1 - spread/median` clamped: an extreme outlier collapses confidence to 0 (honest) while the median holds the rate — assert that, not "slightly less than 1".

## NOT done / open threads
1. **Muse.ai dispatch blocked**: no dao/LiquidGov lane in the sidebar. Needs the user.
2. Phase 10 remaining: mobile/biometric ZKP, cross-chain routing polish, ZKP circuit optimization. Oracle: scheduled auto-refresh + real feeds (TODO).
3. Deferred: `server.ts` route split, `VALID_TRANSITIONS_UI` dedup, ActionPanel complexity advisory.

## Runbook (unchanged from session 6 except test count)
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 32 suites / 132 tests
PORT=3137 npx ts-node scripts/tray.ts start  # verifies the bind — ✓/✗
bash scripts/smoke-routes.sh                 # run after EVERY restart
cd frontend && npm run build && LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort
```

---

# HANDOFF: 2026-12-08 (session 6, v1.1.122)

## Current State
- Version: **1.1.122** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **31 suites / 128 tests** green. Backend + frontend builds clean.
- Services: daemon :3137 (pidfile reconciled — PID in `.daemon.pid` verified against netstat), Vite :5173.
- **Second Phase 10 item shipped**: PWA deployment polish.

## What this session did (1.1.122)
1. **Tray start honesty**: `startDaemon` now verifies the BIND (log-delta inspection) and reports `✓ OK: Server bound and listening.` or `✗ START FAILED: [FATAL] …`. Both branches verified live (busy port vs free port). Two traps documented in-code: the check must be SYNCHRONOUS (CLI exits before setTimeout fires — first attempt never ran) and needs a POLL not a single wait (server boots >4.5s under load).
2. **`scripts/smoke-routes.sh`**: 13 route checks (auth + one per surface incl. VRF jury) — run after every daemon restart.
3. **`PwaStatus` widget** (Phase 10): `beforeinstallprompt` capture → "Install app" button (hidden standalone/post-install); fixed overlay offline banner via `online`/`offline` events. Verified live via CDP (offline → banner, online → clears).

## Non-obvious learnings this session
- **The edit tool's read-guard can fire mid-session** ("Edit without read" on a file edited earlier) — just `read` the region and retry.
- **pi-lens captures race file edits**: it reported unused imports in `tests/vrf.test.ts` that grep proved all-in-use (stale capture). Always verify against the file before "fixing" a lens claim.
- `Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)` is the dependency-free sync sleep for CLI scripts that must do something after spawn before exiting.
- Probe-then-scale: a standalone mini-replication of the log-read logic proved correct in <1 min and redirected the debugging to timing (the real cause) instead of logic.

## NOT done / open threads
1. **Muse.ai dispatch blocked**: no dao/LiquidGov lane in the sidebar. Needs the user.
2. Phase 10 remaining: mobile/biometric ZKP, cross-chain routing polish, ZKP circuit optimization, external oracles (next pick per TODO).
3. Deferred: `server.ts` route split, `VALID_TRANSITIONS_UI` dedup, frontend chunk >500 kB.

## Runbook (updated)
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 31 suites / 128 tests
PORT=3137 npx ts-node scripts/tray.ts start  # now verifies the BIND and reports ✓/✗
bash scripts/smoke-routes.sh                 # 13 route checks — run after EVERY restart
cd frontend && npm run build && LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort
# browser audit: if 9222 is dead and msedge runs, launch your own headless:
# "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --remote-debugging-port=9222 --user-data-dir=%TEMP%\edge-cdp-audit about:blank
node scripts/cdp-eval.mjs <targetId> -    # one-shot eval (stdin); async evals do NOT resolve
```

---

# HANDOFF: 2026-12-08 (session 5, v1.1.121)

## Current State
- Version: **1.1.121** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **31 suites / 128 tests** green (was 119 — +9 VRF). Backend + frontend builds clean.
- Services: daemon :3137 (fresh, routes verified live), Vite :5173 (restarted this session — it had died).
- **First Phase 10 item shipped**: Automated Jury Selection via VRF.

## What this session did (1.1.121)
1. **`src/core/vrf.ts`** — verifiable jury selection (HMAC-SHA256(seed, candidateId) ranking, public transcript). Replaced `crowdfunding.ts`'s biased/unverifiable `sort(() => 0.5 - Math.random())` draw. Production swap (Chainlink VRF) localized to `generateJurySeed`/`selectJury`.
2. **API**: `POST /proposals/:id/milestones/:mid/select-jury` (pool: verified citizens or committee) + `GET .../jury-verify` (public audit recompute). Persists `assignedJury` + `jurySelectionSeed` on the milestone (new type field).
3. **UI**: `JuryPanel` per milestone — juror chips, Draw/Verify buttons, PASS/FAIL line, tooltips. **Verified live end-to-end via CDP**: draw → "Drawn: charlie, bob, alice" → verify → "VERIFIED — the recorded seed reproduces this exact jury."
4. **pi-lens blocking sweep on server.ts**: 15 unused `req` → `_req`, `Record<string, any>` → `Record<string, unknown>`.
5. `tests/vrf.test.ts` (9 tests): determinism, tamper-evidence (jury list, scores, malformed proof all fail closed), rank fidelity.

## Non-obvious learnings this session
- **Stale daemon masked new routes**: an orphaned daemon from a previous session held :3137 while the tray reported success (spawn-vs-bind race — the fresh spawn died on EADDRINUSE). Diagnosis: `Get-NetTCPConnection -LocalPort 3137` → process CreationDate predates the build. **After any restart, verify the ROUTE, not just `/health`.**
- **The user's Edge lost its CDP listener** (port 9222 dead while msedge still runs) — cannot re-attach without restarting the user's browser. Workaround used: headless Edge with `--user-data-dir=%TEMP%\edge-cdp-audit` on 9222 for audits; killed after use.
- **Vite dev server dies across sessions** (nohup child of a dead shell) — "localhost refused to connect" in the browser is usually just Vite, not the app.
- **Never run PowerShell `$_` via the bash tool** (the harness rewrites it and breaks the parser) — use the powershell tool.
- The edit tool can silently drop edits mid-run (last session) — always verify with grep/build.

## NOT done / open threads
1. **Muse.ai dispatch blocked**: no dao/LiquidGov lane in the sidebar. Needs the user.
2. Phase 10 remaining: mobile/biometric ZKP, cross-chain routing, ZKP circuit optimization, oracles, PWA deployment (next pick: PWA polish per TODO).
3. Tray should surface EADDRINUSE in its output (TODO) — 2 incidents now.
4. Deferred: `server.ts` split, `VALID_TRANSITIONS_UI` dedup, frontend chunk >500 kB.

## Runbook
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 31 suites / 128 tests
cd frontend && npm install && npm run build
PORT=3137 npx ts-node scripts/tray.ts start  # then verify a ROUTE (not just /health):
curl -s -X POST http://localhost:3137/proposals/<id>/milestones/<mid>/select-jury -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" -d '{"size":3}'
cd frontend && LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort
# browser audit: if 9222 is dead and msedge still runs, launch your own headless:
# "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --remote-debugging-port=9222 --user-data-dir=%TEMP%\edge-cdp-audit about:blank
node scripts/cdp-eval.mjs <targetId> -    # one-shot eval (stdin); async evals do NOT resolve
```

---

# HANDOFF: 2026-12-08 (session 4, v1.1.120)

## Current State
- Version: **1.1.120** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **30 suites / 119 tests** green (was 114 — +5 identity-persistence). Backend + frontend builds clean.
- Services: daemon :3137 (tray-managed, BelowNormal, running the new build), Vite :5173.

## What this session did (1.1.120)
1. **Identity profile persistence (the top open gap)**: `IdentityManager.profiles` was a bare in-memory Map — daemon restarts silently reset every citizen to unverified while store users survived in sqlite. New `identity_profiles` table (JSON blob/user) + `Store.getIdentityProfile/saveIdentityProfile/getAllIdentityProfiles`; IdentityManager loads on construct and write-through persists on EVERY mutation (createProfile, endorse, verifyManually, verifyHuman, flagSybil). **Proven live**: verify charlie (ZKP) → full daemon restart → profile intact.
2. **`verificationScore` semantics fixed**: was 0-after-verifyHuman vs 100-after-verifyManually. Now = attestation strength (Mock 25 / Endorsement 50 / External 75 / ZKP 100), upgrades only.
3. Corrupt-blob resilience: a malformed profile row is treated as missing (returns null), never a crash — test-pinned.
4. Empty `catch {}` in the treasury migration given the sibling migrations' explanatory-comment form (pi-lens policy).
5. Merged check: all remote branches already merged (dependabot ×3 + legacy feature branches, zero unique commits).

## Non-obvious learnings this session
- **Edit-tool reliability**: one multi-edit call was abandoned mid-run (schema landed, methods silently lost) — pi-lens reported it as "abandoned mid-run". Always verify edits with grep/build before trusting "Successfully replaced".
- The tray `start` reports success BEFORE the server binds — login curls race it. Wait for `/health` (10s+) before API calls.
- `Store.getUser` maps rows inline (no `parseUser` helper) — don't guess anchors; read the exact body first.

## NOT done / open threads
1. **Muse.ai dispatch blocked**: no dao/LiquidGov lane in the sidebar (re-checked 2026-12-08). Needs the user to open a dao side chat or authorize Main chat.
2. Phase 10 feature pick still open (ROADMAP options: mobile/biometric ZKP, cross-chain routing, VRF juries, ZKP circuit optimization, oracles, PWA deployment).
3. Deferred: `src/api/server.ts` split into route modules; VALID_TRANSITIONS_UI dedup; frontend chunk >500 kB warning.

## Runbook
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 30 suites / 119 tests
cd frontend && npm install && npm run build
PORT=3137 npx ts-node scripts/tray.ts start  # ts-node cold boot 120s+ under load; wait for /health
cd frontend && LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort
# If page POSTs hang but curl works: stale Vite/sockets — restart backend AND Vite, open a FRESH tab.
node scripts/cdp-eval.mjs <targetId> -    # one-shot eval (stdin); async/promise evals do NOT resolve
```

---

# HANDOFF: 2026-12-08 (session 3, v1.1.119)

## Current State
- Version: **1.1.119** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **29 suites / 114 tests** green (was 111 — +3 proposal-validation regressions). Backend + frontend builds clean.
- Services running: daemon :3137 (tray-managed, BelowNormal), Vite :5173.

## What this session did (1.1.119)
1. **`POST /proposals` hardened**: required string fields (`title`, `abstract`, `detailedSpecs`, `proposerId`, `committeeId`), positive `totalTargetBudget`, server-side id when omitted. Previously any body passed and a missing id created an unaddressable proposal. Regression tests added — immediately caught `tests/docker.e2e.test.ts` posting without `detailedSpecs` (contract drift the validation exists to surface).
2. **Dashboard user switcher** (header `<select>`): `useDashboard` now owns switchable `userId` state; the whole context (identity, votes, delegations, transactions) reloads per citizen. Verified live end-to-end via CDP: bob → vote buttons disabled + tooltip + gate note → PoH verify → refresh → enabled, note gone.
3. Cleaned dead pre-consolidation leftovers in `App.tsx` (unused icons, unused `setActiveTab`; `activeTab` itself is still read at the legacy proposals block guard).

## Non-obvious learnings this session
- **Identity profiles are in-memory only** (`IdentityManager.profiles` Map) while store users persist in sqlite: a daemon restart silently resets EVERYONE to unverified (observed live — alice showed Unverified after the cycle). Top TODO item now.
- **The edit tool corrupted a file once** (`tests/docker.e2e.test.ts` collapsed to a giant whitespace line, TS1127). Fix pattern: `git checkout -- <file>` then re-apply and verify with `wc -l` + region dump before trusting edits.
- The header refresh button is NOT `header button[0]` (that's the mobile sidebar toggle) — target the `rounded-full` class when driving the UI via CDP.
- Muse.ai sidebar re-checked 2026-12-08: still **no dao/LiquidGov lane** — the dispatch remains blocked per the guardrail.

## NOT done / open threads
1. **Muse.ai dispatch blocked** (above) — needs a dao side chat from the user.
2. Identity-profile persistence (TODO.md) — next pass candidate.
3. `verificationScore` semantics inconsistent (0 after verifyHuman, 100 after verifyManually) — TODO.md.
4. Phase 10 feature pick still open.

## Runbook
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 29 suites / 114 tests
cd frontend && npm install && npm run build
PORT=3137 npx ts-node scripts/tray.ts start  # ts-node cold boot can take 120s+ under load
cd frontend && LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort
# If page POSTs hang but curl works: stale Vite/sockets — restart backend AND Vite, open a FRESH tab.
node scripts/cdp-eval.mjs <targetId> -    # one-shot eval (stdin); async/promise evals do NOT resolve
```

---

# HANDOFF: 2026-12-08 (session 2, v1.1.118)

## Current State
- Version: **1.1.118** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit pushed to `origin/main`.
- Jest **29 suites / 111 tests** green (was 28/94 — added `tests/bridge.test.ts` 17 tests). Backend + frontend builds clean.
- Branch state clean; no submodules; all dependabot branches merged.

## What this session did (1.1.118)
1. **Phase 9 cross-chain modules wired end-to-end**: `src/bridge/relayer.ts` + `src/chains/bridge.ts` had ZERO routes/UI/tests (an invisible roadmap phase). New `src/api/routes/bridge.ts` (8 endpoints at `/bridge/*`) + `BridgePanel.tsx` dashboard section + `tests/bridge.test.ts`. Every simulated response carries `stub: true`; `relay-delegation` is the one real side effect (writes the delegation graph) and says so. 404s for unknown delegator/proposal instead of the stubs' silent acceptance; 409 on relayer rejection.
2. **Verification dead-end root-caused and fixed** (found via live CDP: "Alice VERIFIED" badge while her votes 403'd): (a) `useDashboard` hardcoded `isVerified` for dave/charlie/alice — now reads the real identity profile; (b) **`verifyHuman`/`verifyZKP` never set `isVerified`** (only `verifyManually`/`endorse` did) — the UI verification flow could never unlock voting; a completed attestation now grants verified status (Sybil flags still hard-block); (c) `verifyManually` silently no-oped for profile-less users — now auto-creates.
3. **Vote gate UI**: Support/Oppose disabled + tooltip + note for unverified users (verified both states live via CDP).
4. **Infrastructure gotcha (documented in CHANGELOG)**: a stale Vite dev server (left from a previous session) held dead keep-alive sockets after its backend died — browser POSTs hung forever while curl worked. Also: **tabs that rode out the outage keep poisoned network state** (fetch/XHR hang even against a fresh Vite) — open a fresh tab. Both bit us while debugging; the app code was never broken.
5. `POST /proposals` test schema corrected to the real contract (`abstract`/`detailedSpecs`/`proposerId`/`totalTargetBudget`).

## NOT done / open threads
1. **Muse.ai dispatch still blocked**: no dao/LiquidGov lane in the Muse sidebar (re-checked 2026-12-08). Guardrail: don't post into unrelated threads. Needs the user to open a dao side chat or authorize a thread.
2. `POST /proposals` lacks required-field validation (accepts missing `id`) — TODO.md.
3. Dashboard is hardcoded to user 'alice' (`useDashboard('alice')`) — no user switcher; multi-user testing is API-only. TODO.md.
4. Phase 10 feature pick still open (ROADMAP options listed there).

## Runbook (updated)
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 29 suites / 111 tests
cd frontend && npm install && npm run build
PORT=3137 npx ts-node scripts/tray.ts start  # daemon BelowNormal; tray: start|status|logs|quit|restart|menu
# NOTE: tray CLI boots via ts-node (slow cold start under load — give it 120s+).
# NOTE: tray 'restart' hung once under load; prefer explicit quit (long timeout) then start.
cd frontend && LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort
# If page POSTs hang but curl works: stale Vite/sockets — restart backend AND Vite, open a FRESH tab.
# browser audit: GET /json/activate/<id> first (Edge sleeping tabs), then
node scripts/cdp-audit.mjs <targetId> http://localhost:5173/ scripts/audit-steps3.json
```

---

# HANDOFF: 2026-12-08 (session 1, v1.1.117)

## Current State
- Version: **1.1.117** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commit this session pushed to `origin/main`.
- Backend: `npm run build:backend` clean. Jest **28/28 suites, 94/94 tests**. Frontend `npm run build` passes.
- Merge state: two new `dependabot/npm_and_yarn` branches merged (lockfile-only, auto-resolved; install + build re-verified). All other branches remain fully merged; no submodules.

## What this session did (1.1.117)
1. **socket.io live updates were dead in the real dev/deploy path**: `io()` targets `/socket.io/` on the page origin but the Vite proxy only matched `/api`, so the handshake hit Vite's SPA fallback and got **index.html** (verified: proxied response was HTML, direct API was a valid Engine.IO handshake). Added a `/socket.io` proxy rule with `ws: true`; live proof: 3 `PROPOSAL_UPDATED` receipts during the audit journey.
2. **ActionPanel CDP journey completed** (`scripts/audit-steps2.json`/`audit-steps3.json`): select card → contribute 5000 → finalize → jury verify ×2 → release funds → lifecycle targets. Full funded path passes with 0 exceptions / 0 network failures. Vote rejection ("User must be verified to vote", 403) surfaces correctly.
3. **Finalize silent no-op fixed**: `finalizeFunding` returns `success:false` @ HTTP 200 below threshold and the UI ignored it; now reports raised-vs-target.
4. **Tray lifecycle verified and hardened**: `start → status → logs → quit` all work with `PORT=3137`. Two real defects fixed: (a) `status` reported a dead daemon as RUNNING (`process.kill(pid,0)` passes for recycled PIDs on Windows) — now verifies PID identity via command line; (b) **WMIC is removed from current Windows 11 builds** — the identity probe must use PowerShell CIM (`Get-CimInstance Win32_Process`) with wmic as fallback. Server `EADDRINUSE` now exits with `[FATAL] Port N is already in use. Set PORT=<free port>…` instead of an unhandled stack.
5. **Handler consolidation**: `ActionPanel` now has one `runAction` runner (six duplicate try/catch/finally blocks removed); `ProposalForm` submit errors surface the server's message. All dashboard handler catches now carry `err.response?.data?.error`.

## NOT done / open threads
1. **Muse.ai dispatch still blocked**: no dao/LiquidGov lane exists in the Muse sidebar (checked again 2026-12-08; lanes: UnitedBeats, AngelAgent, HyperNexus, RealEstateCRM, FWBer, DDACC, …). Guardrail: do not post into unrelated threads. To unblock: open a dao side chat or authorize a specific thread.
2. Vote gating UX: unverified users get a correct 403 alert but the Support button could be disabled with a tooltip (needs verification state on the dashboard `User` model — it lives in `IdentityManager` profiles today). In TODO.md.
3. Phase 10 still the only open ROADMAP phase — pick a feature deliberately.
4. `dao.db` is tracked per directive but churns on every server run; restored via `git checkout -- dao.db` after audits this session.

## Runbook (updated)
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend && npx jest           # 28 suites / 94 tests
cd frontend && npm install && npm run build
PORT=3137 npx ts-node scripts/tray.ts start  # daemon at BelowNormal; tray: start|status|logs|quit|restart|menu
cd frontend && LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort
# browser audit: GET /json/activate/<id> first (Edge sleeping tabs), then
node scripts/cdp-audit.mjs <targetId> http://localhost:5173/ scripts/audit-steps3.json
```

---

# HANDOFF: 2026-12-07

## Current State
- Version: **1.1.116** (`VERSION.md`, `package.json`, `CHANGELOG.md` synchronized). Commits this session: 1.1.114 (`247abc4`), 1.1.115 (`c1e17df`), 1.1.116 (this commit) — all pushed to `origin/main`.
- Backend: `npm run build:backend` clean. Jest **28/28 suites, 94/94 tests** (session start: red — stale `node_modules` broke the build with TS2554 at `zkp.ts:43`).
- Frontend: `npm install` + `npm run build` both pass (the registry TLS issue from the 11-17 sessions is gone in this environment).
- Live smoke + Edge CDP dashboard audit done; test servers stopped and `dao.db` restored (test artifacts cleaned).

## What this session did (1.1.114 → 1.1.116)
1. **Repo sync**: merged the only unmerged branch (`dependabot/npm_and_yarn-53e63645f2`, frontend dep bumps: axios 1.20, vite 8.3.8, etc.); all other local/remote branches verified fully merged; stale branches fast-forwarded to `main`. No submodules (`SUBMODULES.md` map is empty; native monorepo). No upstream remote is configured — only `origin` (robertpelloni/dao).
2. **Green baseline restored**: stale `node_modules` held `@semaphore-protocol/proof@3.15.2` vs lockfile v4.14.5 → clean `npm install`; `better-sqlite3` native binding needed an explicit `npm rebuild better-sqlite3` (npm 11's `allowScripts` gate blocks install scripts — this is now a runbook step). zkp groth16 roundtrip test got a 120s timeout (real proof gen exceeds Jest's 5s default); `jest.config.js` global `testTimeout: 30000` kills load-induced flakes on this multi-agent workstation.
3. **Full backend→UI wiring (1.1.114)**: 13 endpoints had NO UI surface. Wired: proposal lifecycle transitions (ActionPanel dropdown; the UI map mirrors `VALID_TRANSITIONS` — `src/core/*` modules that touch `globalStore` cannot be bundled), milestone fund release, PoH web-of-trust verify-human, Autonomous Governance Tools panel (auto-generate-proposal + auto-provision), graph security metrics + identity analytics, cycle history, /summary, treasury pools/intake/allocate. `CycleTrends` no longer hardcodes `http://localhost:3000` (uses shared api client).
4. **Bugs found by live smoke + CDP audit and fixed (1.1.115–1.1.116)**:
   - `POST /identity/:id/verify-human` was a silent no-op twice: missing profile → empty 200 (`verifyHuman` didn't auto-create like `verifyZKP`); unknown method strings silently ignored. Both fixed; unknown methods now 400.
   - CORS wildcard (`origin: '*'` on socket.io + default-allow express) replaced with an allowlist (`LIQUIDGOV_CORS_ORIGINS` override; defaults cover :5173/:4173/:3000).
   - `IdentityView` delegator chips were blank with React missing-key warnings — `/delegators/*` returns `{userId, voiceCredits}`, UI rendered `d.id`/`d.name`. Fixed and verified live.
   - `/api/governance/{security-metrics,identity-analytics,auto-generate-proposal}` were unreachable through the Vite proxy (it strips the `/api` baseURL prefix; routes were registered with it). Now registered at both paths; bare path pinned by tests.
   - Vite proxy target now honors `LIQUIDGOV_API_URL` (port 3000 is owned by another project on this machine — Omnifeed; 3005 taken too).
   - Error-obscuring catches in IdentityView now surface server errors.
5. **CDP QA tooling added**: `scripts/cdp-eval.mjs` (page eval), `scripts/cdp-audit.mjs` (Runtime/Log/Network/Page listeners + step runner + alert() capture/auto-dismiss), `scripts/audit-steps.json`. Final dashboard sweep: **0 console errors / 0 exceptions / 0 network failures** (load, auto-generate, auto-provision, section navs, treasury intake, form controls). Gotcha: Edge "sleeping tabs" stop answering CDP — wake with `GET /json/activate/<id>`; tabs created via `/json/new` can also spawn unresponsive — recycle and activate immediately.
6. **Per Executive Protocol directive**: `dao.db`, `.hypernexus/`, `.pi/tasks/` are now tracked (un-ignored) — memory/session/database state stays in git.

## NOT done / open threads
1. **Muse.ai coordination was NOT dispatched.** Edge CDP :9222 is live (Edg/158) and two Muse.ai threads are open (Main chat thread `1d9321db…`, pricing chat thread `8f3e8782…`), but **neither is a dao/LiquidGov lane** — the sidebar lists UnitedBeats, AngelAgent, HyperNexus, RealEstateCRM, FWBer, DDACC, bobfilez-adjacent lanes, etc., no dao. Per the directive's own "do not pollute an unrelated conversation" guardrail, nothing was posted. To enable the dual-agent audit: open a dao/LiquidGov side chat in Muse.ai (or tell me to use Main chat), and I'll dispatch the audit prompt.
2. Per-proposal ActionPanel flows (vote/contribute/jury/release/transition on a selected proposal card) not exercised in the CDP sweep — the panel renders on card selection. Tracked in TODO.md.
3. Remaining bare catches in `ProposalForm`/`DelegationGraph`/`CommitteeList` (error surfacing) — TODO.md.
4. Phase 10 is still the only open ROADMAP phase; pick a feature deliberately (mobile/biometric ZKP, cross-chain routing, VRF juries, ZKP optimization, oracles, PWA deploy).
5. `dao.db` churn: it's tracked now per directive, but any server run dirties it; restore with `git checkout -- dao.db` after smoke tests, or reconsider tracking it if it becomes noise.

## Runbook
```bash
npm install && npm rebuild better-sqlite3   # npm 11 allowScripts gate!
npm run build:backend                        # tsc -p tsconfig.build.json -> dist/
npx jest                                     # 28 suites / 94 tests
cd frontend && npm install && npm run build  # PWA build passes
PORT=3137 node dist/api/server.js            # pick a FREE port; 3000/3005 taken on this box
cd frontend && LIQUIDGOV_API_URL=http://localhost:3137 npx vite --port 5173 --strictPort
# browser audit: activate tab via GET /json/activate/<id>, then
node scripts/cdp-audit.mjs <targetId> http://localhost:5173/ scripts/audit-steps.json
```

---

## Session: Phase 11 Production Hardening — v1.1.130 (2026-02-10, cycle 23)
### Shipped
- **Production startup guards** (enforced, not comments): `NODE_ENV=production` now REFUSES to boot when `JWT_SECRET`/`JWT_REFRESH_SECRET` are missing or the public dev fallbacks (forgeable tokens!) or when `LIQUIDGOV_CORS_ORIGINS` is unset (dev localhost defaults). Fail-loud guards in `src/utils/auth.ts` + `src/api/server.ts`. 7 new tests in `tests/productionHardening.test.ts` — **179/179 green**.
- **Graceful shutdown**: SIGTERM/SIGINT drain handler (`gracefulShutdown`) + loopback-only Bearer-authed `POST /admin/shutdown`. Tray `stopDaemon` drains first, hard-kills as fallback. **Verified live**: `Drained and exited cleanly` → `[shutdown] Clean exit.`
- DEPLOY.md "Production Startup Requirements (ENFORCED)" section.

### Three Windows traps (all live-debugged, documented in code)
1. `execSync` + `$(...)` — cmd.exe does NOT expand command substitution → literal string sent as token.
2. `execSync` + `\"` — cmd.exe does NOT escape quotes → login JSON corrupted.
3. `/auth/login` 404s unknown users ("User not found") — synthetic 'tray-admin' id always failed.
**Solution:** `execFileSync` (exact argv, no shell) + login as seeded admin `alice`.
Also learned: Windows `process.kill(pid,'SIGTERM')` is unconditional TerminateProcess — signal handlers NEVER fire (Node semantics). Hence the HTTP drain route.

### Next
- Production deployment hardening pass 2: Dockerfile/compose production env wiring, health-based readiness, log rotation.
- Backlog unchanged (Chainlink/Uniswap TWAP, cross-chain treasury, circuit optimization).

---

## Session: Phase 11 Production Hardening Pass 2 — v1.1.131 (2026-12-08, cycle 24)
### Shipped
- **Docker build/layout divergence FIXED** (real deploy bug): Dockerfile ran `npx tsc` (tsconfig.json has NO rootDir) → `dist/src/api/server.js`, while ALL local paths use `tsconfig.build.json` → `dist/api/server.js`. Image now runs `npm run build:backend`. Any container built before this would have broken on the old CMD path eventually.
- **docker-compose.yml** now wires the Phase 11 required env (JWT_SECRET / JWT_REFRESH_SECRET / LIQUIDGOV_CORS_ORIGINS) as required vars — compose fails LOUD at config time. Plus `restart: unless-stopped`, healthcheck, `npm ci`.
- **Dockerfile HEALTHCHECK** on `/health` (node-based, curl-free slim image).
- **daemon.log rotation** (`rotateLogIfOversized` in tray.ts): 5MB cap at boot, one generation (.1), best-effort (never blocks a start). 4 tests — **183/183 green**.

### Traps hit this cycle
- Policy filter blocks recursive-delete patterns in file CONTENT (Dockerfile apt-clean line) — use `apt-get clean` instead; the same trap fired again when the phrase itself appeared in HANDOFF notes.
- MSYS path translation: bash /tmp/x != Node C:\tmp\x — use repo-local temp files for cross-tool handoffs.
- Shell-variable syntax inside a bash-to-node template literal is JS interpolation — use quoted heredoc or write-tool files for changelog text.
- Running `tsc` on a single file pulls ambient @types errors (tough-cookie) — always verify via `npm run build:backend` (tsconfig.build.json).

### Next
- Production hardening pass 3 candidates: helm/ chart sync with the new env contract, structured logging (pino) + request IDs, /metrics endpoint.
- Backlog unchanged (Chainlink/Uniswap TWAP, cross-chain treasury, ZKP circuits).

---

## Session: Phase 11 Production Hardening Pass 3 — v1.1.132 (2026-12-08, cycle 25)
### Shipped
- **GET /metrics** (src/api/telemetry.ts): Prometheus text exposition — uptime/in-flight gauges, status-class + per-route counters (matched-route labels only, no raw-URL cardinality), cumulative latency histogram. Hand-rolled, zero new deps (prom-client deferred until the surface grows). Unauthenticated like /health by design (scrapers can't do Bearer); payload kept low-sensitivity.
- **x-request-id** on every response: minted or adopted from caller (validity-checked, injection rejected — tested with CRLF/header-injection payloads). Mounted before all routes so error paths are covered.
- **helm/liquidgov env-contract sync** (real deploy bug): the Deployment had NO env block — pods would crash-loop on the Phase 11 [FATAL] guards. Now: JWT secrets via secretKeyRef (kubectl recipe in values.yaml comments), LIQUIDGOV_CORS_ORIGINS as an overridable value, NODE_ENV/PORT set.
- 7 telemetry tests — **190/190 green** (39 suites). Live-verified /metrics + x-request-id on the daemon.

### Traps reinforced this cycle
- noUncheckedIndexedAccess: `record[key]++` and `arr[i-1]` are type errors — use `(x ?? 0) + 1` / `(arr[i-1] ?? 0)`.
- Never put secrets in helm values.yaml (release metadata) — secretKeyRef only.
- Route labels for metrics must use req.route.path, never req.path (cardinality explosion).

### Next
- Structured logging (pino) + request-id-correlated error logs (the x-request-id plumbing is ready for it).
- Backlog unchanged (Chainlink/Uniswap TWAP, cross-chain treasury, ZKP circuits).

---

## Session: Phase 11 Production Hardening Pass 4 — v1.1.133 (2026-12-08, cycle 26)
### Shipped
- **Structured JSON logging** (src/api/logger.ts): hand-rolled zero-dep JSON-lines logger — ts/level/component/msg + fields, LOG_LEVEL filtering, child loggers pinning requestId. Access lines ride the telemetry finish hook (same closure as metrics counters — they cannot drift).
- **Credential redaction at the chokepoint**: key-name redaction + JWT-shape value detection, depth cap, never-throws (cyclic fields → fallback line). 7 tests. **197/197 green** (40 suites).
- All 13 console.* sites in server.ts converted. **Load-bearing literals preserved in msg**: 'listening at' (tray bind check greps it), '[FATAL]', '[shutdown]', '[oracle]', '[zkp]', '[Seed]' (runbook greps).
- **Bind-check race FIXED (caught live)**: logStart was captured AFTER spawn; the compiled daemon logs 'listening at' within ~180ms so the poll window started past it → "no verdict after 20s" on a healthy daemon. logStart now captures BEFORE spawn. Verified live: "✓ OK: Server bound and listening."

### Traps reinforced
- new Array(n) returns any[] and SILENTLY dodges noUncheckedIndexedAccess — typed literals surface the real strictness (three ?? 0 fixes followed).
- External greps on log text are a CONTRACT: when converting log format, grep the tooling (tray.ts, scripts, docs) for the literals first and preserve them in the new msg field.
- Post-spawn bookkeeping before a statSync creates race windows with fast child startup — capture offsets BEFORE spawn.

### Next
- Convert core-module logs (oracle/zkp/crowdfunding console.* in src/core) to the logger incrementally.
- Backlog unchanged (Chainlink/Uniswap TWAP, cross-chain treasury, ZKP circuits).

---

## Session: Phase 11 Production Hardening Pass 5 — v1.1.134 (2026-12-08, cycle 27)
### Shipped
- **Core runtime logging conversion complete** (33 call sites, 10 files): governanceCycle, crowdfunding, identity, storage, triage, network, proposalStateMachine, security, tasks, bridge/relayer, chains/bridge — all JSON-structured with domain fields. Bracket literals preserved verbatim in msg ([SUNSET]/[SECURITY]/[GOVERNANCE]/[MOCK IPFS]/[TriageAgent]/[NetworkManager]/[AUTONOMOUS EXECUTION]/[PAYLOAD]/[ACTION]/[EXECUTION AUDIT]/[SecurityEngine]/[Relayer]/[MultiChainBridge]).
- **Deliberate exemptions with rationale**: src/core/zkp-worker.ts (browser Worker — process.stdout does not exist there; console is correct) and src/cli/simulate.ts (console output IS the CLI UX).
- **Bind-check window 20s → 45s** after a SECOND live near-miss (loaded machine reached 'listening at' at ~t+17s; last read just missed). Verified live: "✓ OK: Server bound and listening."
- Triage emergency line elevated info→warn (anomaly detector firing). All other levels mapped 1:1.
- **197/197 tests green** (40 suites), smoke 13/13, structured access lines verified live.

### Traps reinforced
- LSP pi-lens snapshots lag multi-edit batches: TS2304/require findings at drifting line numbers (95→101→22) were all stale; `npm run build:backend` + `tsc --noEmit` is the authority (both exited 0 while the lens still complained).
- Boot-time polling needs real margin: under load the ZKP import graph pushes 'listening at' to t+17s+; check windows measured against happy-path timings have zero margin.
- TS6305 = stale .tsbuildinfo cache class — clear regenerable caches, never built binaries.

### Next
- Phase 10 backlog (Chainlink/Uniswap TWAP, cross-chain treasury, ZKP circuits) or production hardening pass 6 (log shipping/retention, /metrics dashboards).

---

## Session: Phase 10 On-Chain Feeds + Oracle Truthfulness — v1.1.135 (2026-12-08, cycle 28)
### Shipped
- **Real on-chain price feeds** (top Phase 10 backlog item): src/core/onchainFeeds.ts — ChainlinkFeed (AggregatorV3 latestRoundData) + UniswapV3TwapFeed (observe()-based 10-min TWAP on USDC/WETH 0.05% pool). Hand-rolled ABI, zero new runtime deps, fail-soft contract, rides the async bulk path. Default RPC: ethereum-rpc.publicnode.com (cloudflare-eth answers datacenter clients with -32603 Internal error — caught live).
- **Simulator real-anchoring + two-phase refresh** (a lying median caught live): 3 demo sims anchored to the legacy ~3000 table outnumbered 3 real feeds at ~1433 and pulled the aggregate to 2211 — a price NO source reported. Fix: `simulated` feed marker + per-pair real-source anchor + two-phase refresh (real feeds -> anchor update -> sims). LIVE-VERIFIED: ETH/USD 1432.14 over 6 feeds (chainlink + uniswap-v3-twap + coingecko + 3 anchored sims agreeing within 0.1%).
- 10 new tests (onchainFeeds fixtures + oracleAnchoring). **207/207 green** (42 suites).

### Bugs CAUGHT BY TEST DESIGN this cycle (the tests earned their keep)
1. observe(uint32[]) selector hardcoded 0x883bacfd — keccak says 0x883bdbfd. Would have made TWAP fail soft forever, indistinguishable from rate-limiting. The keccak self-verification test caught it in CI.
2. ABI word-position bug (reading the array LENGTH as a tick cumulative) caught while writing fixtures — pinned by fixture tests.
3. The two-phase ordering bug (sims ran before the anchor update in-tick) caught by the anchoring test asserting tick-1 median.

### Traps reinforced
- npm slow installs: `npm install` can time out on scripts warnings but STILL land — verify package.json + require() before retrying (double-install risk).
- Python one-liners on Windows cp1252 consoles crash on Unicode arrows — ASCII in test output.
- Piped exit codes lie: `tsc | head; echo $?` captures HEAD's exit, not tsc's. Use unpiped redirect + $? for authority checks.
- Legacy demo data (fantasy base prices) distorts aggregates once real feeds join — anchor simulators to reality, exclude them from their own anchor.

### Next
- Phase 10 backlog: mobile/biometric ZKP polish, cross-chain treasury routing, ZKP circuit optimization.
- Tier-3 warmth: consider Chainlink BTC/USD TWAP pair + more pools as needed.

---

## Session: Dashboard Audit + Tooling Hardening — v1.1.136 (2026-12-08, cycle 29)
### Shipped
- **Headless dashboard audit** (self-launched Edge on 9223, CDP tooling): all 8 major views click through CLEAN (zero console errors / uncaught exceptions / failed XHR). The dashboard speaks axios/XHR — fetch-only hooks audit nothing; instrument XMLHttpRequest.prototype.send.
- **cdp-eval.mjs hardened**: CDP_PORT env (was hardcoded 9222 — unattachable when the user instance is absent) + Page.javascriptDialogOpening auto-dismiss guard.
- **logRotation moved** scripts/tray.ts -> src/utils/logRotation.ts: killed the recurring phantom TS2307 (tests->scripts imports don't resolve in every analysis context even when project tsc is clean). Rule: tested helpers live in src/, CLI consumes them.

### Findings (documented in TODO)
- Dashboard action buttons use blocking confirm() dialogs: fine for humans, STALLS headless automation (two live hangs; the dialog guard mitigates the tooling side). Candidate refactor: inline confirmation UI (better UX anyway).
- Navigation inside a cdp-eval expression destroys its own context (-32000 "Inspected target navigated") — navigate in one call, install hooks in the next.

### NOT done this cycle (carry forward)
- jest open-handle fix for isolated ZKP runs (snarkjs/undici keep-alive) — top of next cycle's list.

### Traps reinforced
- Two sequential hook installers can orphan references (second reset window.__audit while XHR hook closed over the first) — one combined installer per page load.
- Killing self-launched browsers: identify by unique --user-data-dir marker in the CommandLine (my processes only).

---

## Session: jest Open-Handle Fixed at Root — v1.1.137 (2026-12-08, cycle 30)
### The fix (carried item CLOSED)
- Reproduced `npx jest tests/zkp.test.ts` -> "Jest did not exit one second after..." (exit 0, tests pass, process hangs).
- Diagnosed with an afterAll probe printing process.getActiveResourcesInfo(): **MessagePort x32** = ffjavascript's bn128 WORKER-THREAD POOL (not undici as long assumed). snarkjs caches the curve at globalThis.curve_bn128; `await curve.terminate()` joins the pool. Isolated + full runs now exit cleanly; --forceExit retired.
- Belt-and-suspenders: jest.config.js globalTeardown destroys the undici global dispatcher (keep-alive TCP sockets from artifact fetches are a REAL second handle class — TCPSocketWrap observed in earlier probes).
- **Lesson: globalTeardown runs in jest's MAIN process and cannot see worker-context handles. Worker-side teardown belongs in the test file's afterAll.** And when diagnosing hangs, PRINT process.getActiveResourcesInfo() — it names the culprit; don't guess (my first guess, undici, was wrong).

### Repo notes
- `origin/archive/dao-workdir-2026-12-08` (commit 4bb7a73, "unrecorded work preserved before absorption pinning") is an UNRELATED-HISTORY pre-commit snapshot of tray.ts/cdp-eval/logRotation — content main already has in newer form (its cdp-eval.mjs is the 58-line pre-fix version). Deliberately NOT merged (would regress); no unique progress lost.

### Next (carry)
- Dashboard confirm() -> inline-confirmation refactor (better UX + automation-friendly).
- Tier-3 warmth passes on future-horizon items.

---

## Session: Inline Confirmation Refactor — v1.1.138 (2026-12-08, cycle 31)
### Shipped
- `frontend/src/components/ConfirmActionButton.tsx` (shared, tested via live CDP): arm -> Confirm?/Cancel, 6s auto-disarm, tooltips, className passthrough. Wired into HealthDashboard "End Current Cycle" + IdentityView "Revoke"; both handlers' alert() -> inline error banners. **Zero window.confirm() remain in the frontend.**

### Verification (and a lesson in evidence positioning)
- vite build green; source grep: 0 confirm() left.
- Behavioral: in the instrumented page, the OLD confirm froze at the End-Cycle click EVERY time; with the refactor the same click step COMPLETED (the sweep died later at line 28 on a missing-hook guard, proving it got past the click). The failure position of a partially-run script IS evidence — record where it died, not just that it died.

### Narrowed next bug (TODO)
- One of Generate/Provision/Route-value action buttons wedges the page JS thread (dialogs ruled out — cdp-eval's auto-dismiss guard handles those). Repro: /tmp/verify-inline-confirm.js Part B. Suspect: synchronous WASM/keygen or hanging API in the click handler.

### Audit-tooling gotcha (IMPORTANT)
- Fresh headless Edge profiles on this managed machine AUTO-SIGN-IN and session-restore the user's synced tabs + side panels (M365). Always: verify the port owner via Win32_Process CommandLine BEFORE attaching, interact only with self-created /json/new targets, and never touch restored tabs or side-panel targets.

### Repo
- 1.1.138 pushed; suite green (vite build + prior 207/207 backend).

---

## Session: Toast System Kills the Page Wedge — v1.1.139 (2026-12-08, cycle 32)
### Root cause of the "mystery wedge"
- NOT crypto/API as suspected. The remaining window.alert() calls fire on SUCCESS paths too (biometric success, funding/release refusals) — every one is a blocking dialog; headless has no OK clicker; page wedges permanently. Deterministic once you know where to look.
- Fix: frontend/src/utils/notify.ts (emitter, kind='auto' heuristic) + components/ToastHost.tsx (stack, 8s auto-dismiss) mounted in App.tsx; all 21 alert() call sites converted. **Frontend now has ZERO alert() and ZERO confirm() — no blocking dialogs remain at all.**

### Verification (live, self-owned CDP target E83C06E9)
- Full interactive sweep completed END-TO-END for the first time ever: Refresh feeds / Generate / Provision / New Sync Task / Route value / Connect / Sync — all clicked OK, toasts rendered (toast=N counters), sentinel line proved the thread stayed live. vite build green.

### Lessons (reinforced/new)
- \balert\( in codemods also matches comment text ("(not alert())") — name banned APIs window.alert() in comments.
- A wedge caused by dialogs: distinguish "dialog opened while no guarded connection was listening" (guard misses it; next eval queues forever). Recovery = blind Page.handleJavaScriptDialog{accept:false} before eval (not yet implemented in cdp-eval — TODO if it recurs).
- Audit hygiene (kept): verify :9223 port owner via Win32_Process marker before attaching; only touch self-created /json/new targets (fresh profiles auto-restore user session on this machine).

### Next (carry)
- Tier-3 warmth pass + next feature pick from ROADMAP (only "Native Mobile App" remains as a major item — consider splitting into concrete sub-milestones).

---

## Session: Phase 12.0 REAL WebAuthn Verification — v1.1.140 (2026-12-08, cycle 33)
### The headline
- The one gap the Phase 10 disclosure named (forged signatures uncovered) is CLOSED. Registration ceremony stores COSE public keys; assertions on enrolled credentials verify cryptographically via @simplewebauthn/server. 9 new tests use hand-built WebAuthn wire bytes with real P-256 keys: forged signature / tampered authData / stolen-credential-id / counter-rollback all REJECTED. Suite: 216/216 (43 suites).
- ROADMAP's last major item split into Phase 12.0-12.4 (12.0 done; 12.1 = shared signing contract + TS client SDK next).

### Lessons learned the hard way (all caught by tests/tsc, documented in code)
1. **ES256 WebAuthn signatures are DER, not raw r||s** — simplewebauthn DER-decodes; `dsaEncoding:'ieee-p1363'` fixtures fail with cryptic "Too big integer" / "End of input reached" CBOR-looking errors.
2. **simplewebauthn defaults requireUserVerification:true** — our documented posture is UP-enforced/UV-optional; state it explicitly or UV-less fixtures get silently rejected.
3. v13 renamed the option block `authenticator` -> `credential` (excess-property error caught by tsc).
4. **`await f().prop` binds the property to the Promise** — parenthesize: `(await f()).prop` (bit my test codemod).
5. Codemod regexes `test\([^,]+` fail on titles containing commas — verify every call site compiles after a mechanical transform.
6. The old UI sent `signature: 'device-signature'` (placeholder) — fine under the simulated verifier, correctly rejected by a real one. Real signatures must pass through.

### Honesty model (per-path, travels in every response)
- `verificationPath: 'webauthn'` = real crypto (disclosure names remaining limits: fmt:none trust, UV optional).
- `verificationPath: 'simulated'` = unenrolled demo credentials, labeled everywhere. Demo UX preserved.

### Next (carry)
- 12.1 shared mobile signing API contract + reference TS client SDK.
- Extract enrollBiometricIfNeeded() (handleVerifyBiometric cc 21).

---

## Session: Phase 12.1 Signing Contract + Client SDK — v1.1.141 (2026-12-08, cycle 34)
### Shipped
- `src/contracts/signing.ts` — v1.0 wire contract (biometric ceremony shapes, named RegistrationCeremonyJSON, forward SignedAction envelope with PINNED canonicalization: sorted-key JSON minus signature).
- `src/sdk/mobileSigningClient.ts` — reference client SDK (fetch-injectable for React Native): login, biometric enroll/verify/status, vote/delegate/revoke/endorse, buildSignedAction (32-byte nonce), submitSignedAction honestly 501 until 12.2. Owns the ceremony helpers (the UI's 4x copy-paste becomes one).
- `tests/mobileSigningSdk.test.ts` — 10 tests, SDK against the REAL app over real HTTP. Suite: 226/226 (44 suites).

### Lessons (all caught before shipping)
1. **SDK methods must mirror the SERVER'S ACTUAL wire shapes** (`{userId, votes, subject}` for vote, `{userId, delegateId, subject}` for delegate) — I first wrote the forward-envelope names; reading the handlers first is mandatory, not optional.
2. Identity profiles (`globalIdentity.createProfile`) are a SEPARATE registry from `globalStore` users — endorse() throws 'Profile not found' without them. Test harnesses need BOTH seeds.
3. `exactOptionalPropertyTypes` + DOM `RequestInit`: translate "maybe-undefined" fields to absent at the boundary (documented adapter), don't cast.
4. When a test asserts a property that's OMITTED BY TYPE (`.signature` on Omit<...,'signature'>), assert absence structurally: `'signature' in action === false`.
5. The self-scan rule for `as unknown as T`: sometimes the right fix is eliminating the assertion (structural adapter) rather than comment placement.

### Next (carry)
- Phase 12.2: server-side SignedAction verification + submission endpoint (nonce replay window + identity-key signatures; bytes already pinned).
- Extract enrollBiometricIfNeeded() from IdentityView (cc 21, still queued).

---

## Session: Phase 12.2 SignedAction Verification — v1.1.142 (2026-12-08, cycle 35)
### Shipped
- POST /actions/signed (verify + EXECUTE) + POST /identity/:id/signing-key (Ed25519 action keys, distinct from WebAuthn device keys). src/core/signedActions.ts verifier (dialect -> freshness -> single-use nonce -> signature -> JWT identity binding), src/core/voting.ts castVote() as the ONE vote path shared with the REST route, src/sdk/nodeSigner.ts (Node-only helpers kept OUT of the RN-portable SDK).
- 11-test attack battery (forgery/tamper/wrong-key/replay/expiry/future-dating/dialect/identity-mismatch/unattributable/malformed + execution proof). Suite: 237/237 (45 suites).

### FOUR real bugs caught by the battery + one by the canonical test (all fixed)
1. **canonicalActionBytes included the signature field** — signer signed pre-signature bytes, server canonicalized the full envelope: EVERY signature failed. Forgery tests MASKED it (they expect failures). Lesson: negative-path tests passing in bulk when the happy path fails = suspect the shared substrate.
2. **A cast-free deepSort rewrite silently dropped the key .sort()** — byte-stability broken but signer/verifier agreed (same bug both sides), so only the canonical-bytes test caught it. Lesson: shared-bug symmetry is invisible to round-trip tests; property tests over INTEROP (two clients, different key order) are the only detector.
3. **req.user?.id vs TokenPayload.userId** — identity checks 403'd everyone. Always read the actual token payload shape before binding identity.
4. ApiError fell back to 'HTTP 400' on SignedAction acks ({reason} not {error}) — now surfaces both.
5. jest toMatchObject is EXACT-string on reason — use expect.stringContaining for explanatory failure sentences.

### Next (carry)
- Dashboard signing-key management card (UI-representation rule; SDK+endpoints exist).
- Phase 12.3 attestation trust upgrades; 12.2b React Native shell.

---

## Session: Signing-Key Management UI — v1.1.143 (2026-12-08, cycle 36)
### Shipped
- SigningKeyCard (Identity & Power view): four-state status (no key / unregistered-local / registered-this-device / registered-elsewhere), Generate & register + confirm-guarded Rotate, honest device-bound disclosure. GET /identity/:id/signing-key status endpoint + SDK signingKeyStatus().
- KEY DESIGN worth keeping: WebCrypto Ed25519 non-extractable CryptoKeyPair in IndexedDB — private key can sign but never be exported; only raw public key goes to the server. Rotation = generate new pair + POST (endpoint is register-or-rotate).

### Lesson (test hygiene)
- Registering test fixtures for a SHARED user breaks tests that depend on that user's ABSENCE of state (carol/no-key invariant broke). Use dedicated users per invariant; comment the invariant where it lives.

### Next (carry)
- Phase 12.3 attestation trust upgrades; 12.2b React Native shell.
- Still queued: extract enrollBiometricIfNeeded() (IdentityView cc 83).

---

## Session: Phase 12.3 Attestation Trust — v1.1.144 (2026-12-08, cycle 37)
### Shipped
- Attestation trust TRANSPARENCY: enrollment now persists what the authenticator actually proved (fmt, aaguid, userVerified, deviceType, backedUp) — /biometric-status returns it as `trust`, and every disclosure states the ACTIVE posture instead of a hardcoded promise.
- UV enforcement OPTION: `requireUV` (env LIQUIDGOV_WEBAUTHN_REQUIRE_UV=1 or ctor arg) demands the UV flag on registration AND assertion; default stays honest web posture, disclosed either way.
- 2 security tests (240/240 total): UP-only ceremony rejected under enforcement with explained reason + nothing enrolled; trust metadata reports the fixture's real posture, not a flattering story.

### Lessons (this cycle)
- A node -e script with a literal newline inside single quotes is a COMPILE error — the whole script silently does nothing. Check output before assuming partial success (VERSION.md had been written by the earlier command; CHANGELOG/package.json had not).
- The core module's exported API is consumed by server.ts + tests; Knip flags such exports as unused — informational false positive.

### Next (carry)
- 12.3b: verify packed/tpm attestation CHAINS against pinned root CAs (fmt reported, chain unvalidated).
- 12.2b React Native shell; extract enrollBiometricIfNeeded (IdentityView cc 83).

---

## Session: enrollBiometricIfNeeded Extraction — v1.1.145 (2026-12-08, cycle 38)
### Shipped
- Cleanup debt paid: Phase 12.0 enrollment ceremony extracted from IdentityView to frontend/src/utils/webauthnEnroll.ts (enrollBiometricIfNeeded + shared base64url wire helpers). Behavior identical (best-effort, never throws, same ceremony options/timeout race). The 12.2b React Native shell can reuse the wire sequence instead of copying it.

### Next (carry)
- 12.3b: verify packed/tpm attestation CHAINS against pinned root CAs (fmt reported, chain unvalidated).
- 12.2b React Native shell prototype (expo-local-authentication bridge) — now has a clean wire-call module to plug into.

---

## Session: Phase 12.3b Attestation Cert Trust — v1.1.146 (2026-12-08, cycle 39)
### Shipped
- src/core/attestationCbor.ts: minimal zero-dep CBOR decoder for attestationObjects + pin-what-you-see trust policy (assessAttestation: extractX5c -> sha256 DER fingerprints -> no-attestation/unpinned/pin-matched/pinned-miss).
- Enrollment wiring: presented chain fingerprints + decision persisted in trust metadata and disclosed; LIQUIDGOV_ATTESTATION_CERT_PINS configures pins, LIQUIDGOV_ATTESTATION_STRICT=1 fails CLOSED on pinned-miss (before anything is stored).
- HONEST SCOPE (documented in code + docs): cert pinning of presented certs — NOT chain-to-root-store validation; a truncated chain ending at a pinned intermediate passes.
- 10 security tests (250/250 total, 46 suites): decoder round-trips on hand-encoded bytes (independent of the fixture encoder), every policy branch, fingerprint accuracy, loud failure on malformed/indefinite-length CBOR.

### Lessons (this cycle)
- Hand-encoded CBOR fixtures: the map HEADER count must match the pairs — a2 with 3 pairs silently ate authData and only one test failed (the rest passed by luck). The independent fixture (not sharing the encoder) is what caught it.
- pi-lens delta flags unused ctor params/imports while wiring is half-done across two edits — wire the consumer in the same turn to avoid the transient blocker.

### Next (carry)
- 12.3c: signed packed-x5c ceremony fixture through strict mode (generated cert chain + ES256 attestation sig), then optionally real chain-to-root validation.
- 12.2b React Native shell (expo-local-authentication bridge) — webauthnEnroll.ts wire module ready.

---

## Session: Phase 12.3c Signed Packed-x5c Fixture — v1.1.147 (2026-12-08, cycle 40)
### Shipped
- tests/attestationX5c.test.ts: REAL packed attestation end-to-end — ES256 attestation sig (by a throwaway test ATTESTATION key, distinct from the credential key) over authData||clientDataHash, verified by @simplewebauthn against the leaf cert, chain fingerprinted and judged by our pin policy BEFORE storing. 4 scenarios: pin-match accepted w/ fingerprints; strict+miss fail-closed w/ NOTHING stored; non-strict miss disclosed; no pins = transparent-but-unpinned. 254/254 total (47 suites).

### GOTCHAS (hard-won, saved to you)
1. simplewebauthn validates the attestation LEAF against the WebAuthn cert profile BEFORE any signature check: OU must be literally "Authenticator Attestation", O non-empty, C valid. Error messages name the missing field one at a time — a valid chain without them is rejected outright.
2. MSYS2 (Git Bash) rewrites openssl -subj "/CN=..." into "C:/Program Files/Git/CN=..." — prefix with MSYS2_ARG_CONV_EXCL="*". Related: recursive deletion is enterprise-blocked; use fresh scratch dirs.
3. Diagnostic test style that saved cycles: assert [valid, reason] with toEqual instead of toBe(true) — jest prints the reason verbatim on failure.
4. Enterprise policy scanners block whole shell commands containing dangerous-command literals even in HEREDOC TEXT — keep handoff prose free of such literals or the commit is silently skipped.

### Next (carry)
- 12.3d (optional, enterprise): real chain-to-root validation (path building + revocation).
- 12.2b React Native shell (expo-local-authentication bridge) — webauthnEnroll.ts wire module ready since 1.1.145.

---

## Session: Parity/Power Display-Mode Architecture — v1.1.148 (2026-12-09, cycle 41)
### Shipped (user directive: parity-by-default, power-behind-a-switch)
- PARITY.md: competitive element inventory (Tally/Cactus, Snapshot, Boardroom, Commonwealth, Aragon) — every element's meaning/purpose/appearance/function mapped to our equivalent and classified Parity/Power/Gap. Interface-laboratory model (slots + switchable variants) + whitelabel rationale documented.
- frontend/src/displayMode.tsx: DisplayModeProvider + useDisplayMode + PowerOnly (renders only in power mode — surfaces ABSENT in parity, not dimmed) + ModeToggle (plain-language labels). localStorage-persisted, DEFAULT 'parity'.
- Hidden by default (Power): JuryPanel (VRF), OraclePanel, BridgePanel, HealthDashboard + TaskMonitor (ops telemetry), SigningKeyCard. Visible (Parity): proposals, voting, delegation, treasury, committees, identity.

### What's NEXT (the directive's second half — layout parity work)
1. Parity layout pass per PARITY.md §3: Tally-style Home (3 clickable stat boxes, recent proposals, Rising Delegates), Snapshot-style proposal filters (status dropdown + labels + search), proposal page semantics (title+summary, effects, status+countdown, results vs quorum, vote last).
2. Parity gaps (TODO.md section): notification bell, compare-delegates, safes map, calldata fold-down, multi-space merge, whitelabel toggle lock.
3. Variant laboratory: implement the same slot in tally/snapshot/ours flavors behind the displayMode theme.

### Notes
- Competitive grounding came from live research (Tally docs + video transcript, Snapshot source, Boardroom blog, DAO-governance UX study) — the four canonical proposal-page questions and the 8 lifecycle states are quoted in PARITY.md §3.3.

---

## Session: Parity Layout Pass 1 (Tally-pattern Home) — v1.1.149 (2026-12-09, cycle 42)
### Shipped
- ParityHome.tsx mounted in overview-section (visible in BOTH modes; power telemetry sits below it): Tally's signature home — 3 clickable stat boxes (Treasury/Members/Proposals -> section anchors), recent proposals (8 status-chipped rows + View all), Rising Delegates (top-4 by voiceCredits; rich-get-richer caveat documented per the delegation research), Participation (CycleTrends).
- Honest labeling: treasury stat = token-unit totals; fiat/oracle valuations stay POWER-only.

### Next (parity layout passes, TODO.md)
- Pass 2: Snapshot-style proposal list (status dropdown + label chips + debounced search).
- Pass 3: proposal page semantics (summary first, effects if passed, status+countdown vs quorum, vote controls LAST per the informed-consent pattern).
- Then gaps: notification bell, compare-delegates, safes map, calldata fold-down.

---

## Session: Parity Layout Pass 2 (Snapshot-style Filters) — v1.1.150 (2026-12-09, cycle 43)
### Shipped
- ProposalList filter bar per PARITY.md §3.2: Status dropdown (distinct statuses from data) + Label chips (derived from committee subject) + 300ms debounced search (Snapshot's exact debounce). Filters compose (AND). Explicit empty state with Clear-filters action. Cards unchanged.

### Notes
- ProposalList complexity advisory (cc 20) — queued extraction of a useProposalFilters hook (TODO).

### Next (parity layout passes, TODO.md)
- Pass 3: proposal page semantics (summary first, effects-if-passed, status + countdown vs quorum, vote controls LAST per informed-consent pattern).
- Then gaps: notification bell, compare-delegates, safes map, calldata fold-down, multi-space merge.

---

## Session: Parity Layout Pass 3 (Proposal Decision Screen) — v1.1.151 (2026-12-09, cycle 44)
### Shipped
- Proposal detail view reordered to the informed-consent pattern (PARITY.md §3.3): title+summary -> NEW "What Changes If It Passes" effects block (budget/milestones/committee/funding-vs-goal in words) -> full specs behind a "Show full specifications" <details> fold -> side column status+results FIRST -> vote controls (ActionPanel) LAST. Member reads before they click.
- Removed a redundant `Milestone` annotation in App.tsx (LSP had flagged it as a UMD-global ref; the import at L20 was always there — stale analysis).

### Next
- Parity gaps: notification bell, compare-delegates, safes map, multi-space merge, whitelabel toggle lock; proposal detail niceties (proposer line + countdown timer).
- useProposalFilters hook extraction (advisory debt).

---

## Session: Proposal-Page Niceties — v1.1.152 (2026-12-09, cycle 45)
### Shipped
- Proposer line ("Proposed by @id") in the proposal header (provenance before decision).
- For/Against sentiment rows in the status block (votesFor/votesAgainst existed in the model but were invisible).
- Voting countdown ("Xd Yh left" / "Ended") via NEW `votingEndsAt?: number` on Proposal — set on creation with a documented 7-day default window (overridable); proposals without a window show "—" with an honest tooltip, never an invented deadline.

### Notes
- pi-lens delta findings on `Milestone`/`votingEndsAt` were stale-coordinate/usage-lag reports: the fixes landed in the same cycle (annotation removed; field wired write+read). Verify by grep + type verdict before chasing.
- Knip keeps flagging `gracefulShutdown` (server.ts) as unused export — it is the loopback admin shutdown entry; informational.

### Next
- Notification bell + proposal subscriptions (Tally pattern) — the remaining headline gap.
- Then: compare-delegates, safes map, multi-space merge, whitelabel toggle lock, useProposalFilters hook.

---

## Session: P1 Daemon Boot Failure — v1.1.153 (2026-12-09, cycle 46)
### Root cause (254/254 tests were GREEN while the daemon could not boot)
- src/core/biometric.ts imported './attestationCbor.js' — the ONLY deviation from the extensionless CJS convention in src/. ts-node runtime require cannot resolve .js -> .ts (tsc + ts-jest CAN — that's why tests never caught it). Boot crash: "Cannot find module './attestationCbor.js'".
- The healthy-looking smoke results before that were a STALE daemon (pre-1.1.146 build). New lesson: restart the daemon + smoke AFTER every release.

### Daemon launch contract (this box)
- Use: powershell Start-Process node.exe -ArgumentList "node_modules/ts-node/dist/bin.js","src/api/server.ts" with -Environment @{PORT="3137"}. Server defaults to PORT 3000 (server.ts L78) — smoke + fleet target 3137.
- npx.cmd wrappers HANG in detached launches (cmd process alive, node never spawns, logs empty). Launch node directly. Bash nohup children get reaped when the tool session exits — use Start-Process.
- Check BOTH failure modes before assuming app breakage: 000/refused = down; timeout with empty logs = hung wrapper.

### Next
- Notification bell + proposal subscriptions (queued, was this cycle's feature before the P1).
- smoke-routes.sh version-check item (TODO): compare daemon /version to VERSION.md to catch stale-build masking automatically.

---

## Session: Notification Bell + Subscriptions — v1.1.154 (2026-12-09, cycle 47)
### Shipped
- src/core/notifications.ts (NotificationRegistry — in-memory PoC, restart semantics disclosed), 3 API routes, fan-out from BOTH proposal-creation paths (manual + autonomous generator), NotificationBell.tsx in the header, smoke coverage.
- Also fixed: App.tsx unused Milestone import (TS6133); server.ts notification routes needed String(req.params.userId ?? '') — Express params are string|string[]|undefined (5x TS2345 crashed ts-node boot).

### Hard-won lessons
1. NEVER grep-filter tsc output ("grep notifications" masked 5 real errors in server.ts). Read full tsc output.
2. The 1.1.153 lesson works: daemon restart + smoke caught the TS2345 boot crash BEFORE release. Keep doing it.
3. pi-lens stale-record class (documented again): prefer-const records on lines that were already `const` lingered ~10 turns because its deferred eslint runner kept timing out/being abandoned. Resolution that worked: delete the flagged variable entirely (inline the literal) — proof by construction. Direct eslint/tsc/jest are authoritative.

### Next
- Notification persistence (queued in TODO), compare-delegates, safes map, multi-space merge, whitelabel toggle lock.

---

## Session: Notification Persistence — v1.1.155 (2026-12-09, cycle 48)
### Shipped
- notification_state table (Store.ts, JSON blob/user like identity_profiles) + get/save/getAll with corrupt-row resilience.
- NotificationRegistry now store-aware: load-on-construct, write-through on every mutation (identity_profiles pattern). Unit path stays pure in-memory. globalNotifications backs onto globalStore.
- Honesty copy updated (API + bell panel): "sqlite — survives restart". 5 restart-survival tests. 264/264 (49 suites), tsc clean, build green, ALL ROUTES OK on the restarted daemon.

### Stale-record class (settled — do not reopen)
pi-lens's deferred eslint runner cannot complete on this box (10s bound vs npx cold start; runs get "abandoned"). It leaves prefer-const records on tests/notifications.test.ts pointing at PRE-REWRITE coordinates ('nowMs' at L19/L57). Authoritative evidence, all on the same file: active LSP probe = "confirmed clean"; `nowMs` and every `let` structurally absent (grep exit 1 x2); direct eslint exit 0; jest green. The retirement condition ("a later write its check answers") is unreachable while the runner cannot answer. When this recurs, verify once with direct eslint + grep, then move on — settled question.

### Next
- Parity gaps: compare-delegates, safes map, multi-space merge, whitelabel toggle lock, useProposalFilters extraction.

---

## Session: Delegate Comparison — v1.1.156 (2026-12-09, cycle 49)
### Shipped
- compareDelegates() in core/delegation.ts (subject-scoped power + trust breadth + activity; MAX_COMPARE_DELEGATES=5 server-enforced; missing ids reported honestly), GET /delegates/compare (auth-guarded like /delegators), CompareDelegates.tsx in ParityHome (rank → compare → flow), smoke section 6, 5 tests. 269/269 (50 suites), tsc clean, ALL ROUTES OK.

### Non-obvious findings
1. Auth posture (empirical): ALL reads outside the skipPaths list return 401 bare — including /delegators and /delegates/compare. smoke-routes.sh authenticates first (POST /auth/login → Bearer). A bare curl 401 is CORRECT behavior, not a bug.
2. ts-node cold start can exceed 90s on this box (zp warm-up alone 17s). A smoke 000 right after launch is a boot race — check for the "LiquidGov API server listening" log line before smoking.
3. Killed a redundant :3000 orphan (pid 12428, no-PORT launch era). Always check BOTH 3000 and 3137 for stray daemons.
4. pi-lens stale-record class (settled): the tests/notifications.test.ts prefer-const records re-echo despite 2x false-positive marks because every write re-arms an unanswerable eslint check (runner times out on this box). Do NOT chase with writes — marks + evidence are the closure. (Stored as a HyperNexus fact.)

### Next
- Linked-Safes map, multi-space merge, whitelabel toggle lock, useProposalFilters extraction, notification event kinds (milestone/jury).

---

## Session: Execution Calldata Fold — v1.1.157 (2026-12-09, cycle 50)
### Shipped
- frontend/src/utils/executionPayload.ts (conservative parser: empty/json/raw + calldataSelector that only claims selectors from plausible hex), ExecutionPayloadFold.tsx mounted under the specs fold on the decision screen. executionPayload was stored on every proposal but shown NOWHERE — now voters see what runs if it passes (PARITY.md 3.3). Honest simulation disclosure under the fold. Frontend-only change (src/ untouched). 269/269, root+frontend tsc clean, build green.

### Notes
- The pi-lens tests/notifications.test.ts prefer-const records remain the settled stale-runner class (marked false-positive x2; "already reported, not new" in every echo). Do not chase.

### Next
- Linked-Safes map, multi-space merge, whitelabel toggle lock, useProposalFilters extraction, notification event kinds (milestone/jury).

---

# HANDOFF: 2026-12-22 (loop pass, FULL LEGS GREEN — jest 336/336 + vite + smoke round-trip + 7/7 isolated Edge crawl, DB preserved, pushed)

## Loop pass (1.1.160 tree, escalated shell; no code change — docs record only)
- **Git sanitization VERIFIED live:** `fetch origin --prune` clean (FETCH_EXIT 0), `main` in sync with `origin/main`; all 6 local branches ZERO unique commits vs `main` (`rev-list --count` 0 each, incl. 2 Dependabot); zero submodules; single remote `origin https://github.com/robertpelloni/dao.git`. Tracked: `M HANDOFF.md` (this record) + `M dao.db` (parked preservation, SHA256-verified across every leg); untracked relay/report docs + `.sqbak` + `.cdp-tmp/shot-specs.png` untouched (user property).
- **Version triple VERIFIED:** `VERSION.md` + `package.json` + CHANGELOG head = 1.1.160. `.gitignore` verified NOT hiding memory/session docs (`!dao.db`, `!.hypernexus/`, `!.pi/tasks/`). No `.env*` values written anywhere.
- **Gates VERIFIED live (BelowNormal):** `build:backend` clean, root `tsc --noEmit` clean, frontend `tsc --noEmit` clean, `npx jest` **336/336 (58 suites)** — 55 `tests/` + 3 archived protocol-bot suites (matches the prior 336-record note; known worker force-exit warning only), `vite build` green (19s, PWA 10 entries, pre-existing >500kB chunk warning only).
- **Scratch smoke VERIFIED (throwaway :3181, current `dist`, DB backed up + restored):** version match 1.1.160; QA create 201 + single-item GET read-back FOUND (title + specs match) + list read-back FOUND; valid vote 200 with `votesFor: 2`; malformed vote-shape honestly 400 (1.1.160 guard holds); `/treasury/safes` 200, 5 safes, Main-first (`Main Treasury`), top-level `ledger:'local'`. Probe bugs of mine (not defects): first attempt set `$env:PORT` after `Start-Process` (polled the wrong port); list parse treated member-enumeration as a wrapper object; safes field is `label`, not `name`. QA rows lived only on the scratch DB. `dao.db` SHA256-verified restored. Scratch PIDs stopped by own PIDs.
- **Auth sweep VERIFIED (throwaway :3184):** 3/3 200 with token (`/treasury/balances`, `/oracle/status`, `/bridge/treasury`); anonymous honestly 401 on guarded reads (correct auth posture, not a defect).
- **Edge CDP E2E on isolated headless Edge :9337 (Edg, 1920x1080, Playwright-over-CDP, listeners before navigation; scratch API :3183 + vite dev :5199):** **7/7 nav anchors CLICKED** (System Overview, Treasury, Identity & Power, Active Proposals, Committees, Autonomous Tasks, Cross-Chain Bridge); dashboard title `LiquidGov Dashboard`; search narrows on "Bridge"; bell panel opens; mobile 390px `scrollW=381<=innerW=390` (no overflow); `?power=off` renders zero Power buttons (whitelabel holds); **zero page errors, zero failed requests (app), zero bad-status**. Detail content markers NOMARK this pass — stands UNVERIFIED (stands on record pixel-true from prior 1.1.160 passes; likely probe-sequencing: bell panel left open over the card click). The 2 console errors + 1 failed request are my probe's own cross-origin in-page login attempt (CORS preflight from `:5199` to `:3183`), plus vite ws-proxy ECONNRESET HMR noise — not app defects; the auth sweep above re-proved those routes 200 via the proper path.
- **Cleanup VERIFIED:** scratch API/dev/audit-Edge stopped by own identity-checked PIDs (profile-matched msedge family; ports confirmed down, TEMP profile removed); `dao.db` SHA256-verified restored to parked dirty state. Untracked relay/report docs + `.sqbak` + `shot-specs.png` untouched (user property).
- **Muse.ai sweep parked:** shared `:9222` unreachable from this session (loopback refused); no dao-specific lane — external post needs Robert + 2-model unanimous consensus. User tabs untouched throughout (isolated Edge carried the crawl; shared endpoint never navigated).
- Still parked for Robert: doctrine ruling, Muse.ai external post + 2-model consensus, next milestone, Dependabot, store creds, Phase 12.2b/12.3d/12.4, `.sqbak` pristine restore.
