# PROJECT_STATE — Earshot

> Where the project actually stands right now. A progress log, not requirements (those live in `PRD.md`).
> Update at the end of every phase, before committing. Only write what was verified.
> If this file and the repo disagree, the repo wins. Fix this file.

**Last updated:** 2026-12-09 · **By:** Claude (docs setup) · **Commit:** none yet

---

## 1. Right now

- **Active phase:** Phase 0 — Foundation + Gate 0 (PRD §27)
- **Status:** Not started
- **Next step:** Scaffold the monorepo and app shell
- **Blocked by:** nothing for Phase 0. Phase 1 needs the env vars in §9.

## 2. Phase tracker

| Phase (PRD §27) | Status | Verified on | Commit | Review checkpoint |
|---|---|---|---|---|
| 0 — Foundation + Gate 0 | Not started | | | — |
| 1 — Users (Sign in with Solana) + F1 Hear wallet + F2 modes + Try-it | Not started | | | A |
| 2 — F3 Hear a chart | Not started | | | — |
| 3 — F4 Sound alerts + F8 Market Radio | Not started | | | — |
| 4 — F5 Voice commands + F9 Car/gym mode | Not started | | | — |
| 5 — F6 Safe swap | Not started | | | B |
| 6 — F10 Voice limit orders | Not started | | | — |
| 7 — F7 Morning Earful | Not started | | | — |
| 8 — Polish, audit, docs | Not started | | | C |
| 9 — P1: F11, F12, F13 | Not started | | | — |

## 3. Last verification

| Check | Command | Result | Date |
|---|---|---|---|
| Full gate | `npm run verify` | — | — |
| Tests | `npm test` | — | — |
| Lint | `npm run lint` | — | — |
| Build | `npm run build` | — | — |
| Accessibility (axe) | in `npm test` | — | — |
| UI at 390px | screenshot | — | — |
| Fixture checks (PRD §19) | `npm test` | — | — |
| Providers (Gate 0) | `npm run check:providers` | — | — |

## 4. What works (verified)

- Nothing yet.

## 5. Real vs mocked right now

See `REAL_VS_MOCKED.md`. Nothing built yet.

## 6. Live proof

| Item | Value |
|---|---|
| Live URL | — (Adesope deploys) |
| Try-it mode | — |
| Network | Solana mainnet (planned) |
| Real swap signature | none yet |
| Real limit order ID | none yet |

## 7. Demo recordings (PRD §22)

| Act | Ready to record? | Recorded? | Link |
|---|---|---|---|
| Hook (black screen + melody) | no | no | |
| Hear the market | no | no | |
| Safe swap (real) | no | no | |
| Safety lab | no | no | |
| Daily habit | no | no | |

## 8. Known issues and limitations

- None yet.

## 9. Handoff notes

- **Read first:** `CLAUDE.md`, PRD §27 for the active phase, then this file.
- **Branch:** `main` · **Uncommitted work:** none
- **Env vars needed (names only):** `COINGECKO_API_KEY`, `COINGECKO_API_TIER`, `SOLANA_RPC_URL`, `JUPITER_API_KEY`, `MONGODB_URI`, `SESSION_SECRET`, `CLIENT_ORIGIN`, `DEMO_WALLET_ADDRESS`, `PORT`, `VITE_API_URL`, `VITE_SOLANA_RPC_URL`
- **Watch out for:** CLAUDE.md §8 gotchas.

## 10. Build log

Newest first.

- **2026-12-10** — Docs: Try-it mode now also accepts any pasted wallet address (FR-TRY-002); demo wallet set; CoinGecko starts on Demo key.
- **2026-12-09** — Docs created: PRD, CLAUDE, PROJECT_STATE, ROADMAP, README, REAL_VS_MOCKED.

## 11. Manual tasks for Adesope

Non-blocking tasks the agent collects while it keeps building. Blocking tasks stop the agent (CLAUDE.md §10).

| # | Task | Blocking? | Needed by | Status |
|---|---|---|---|---|
| 1 | Add env vars (API keys, RPC, MongoDB) to the cloud environment | Yes, from Phase 1 | Phase 1 | All set except CoinGecko — Adesope is adding a free Demo key now (`COINGECKO_API_TIER=demo`); hackathon key to replace it when it arrives |
| 2 | Choose a public wallet address for Try-it mode (`DEMO_WALLET_ADDRESS`) | No | Phase 1 | Done (2026-12-10) |
| 3 | Test the wallet signing pop-up with a screen reader (Gate 0 item 3) | No | Phase 5 | Open |
| 4 | Real swap test with a small amount | No | Phase 5 | Open |
| 5 | Real limit order create + cancel (≈ $10) | No | Phase 6 | Open |
| 6 | NVDA / VoiceOver walkthrough | No | Phase 8 | Open |
| 7 | Deploy client + server | No | Phase 8 | Open |
| 8 | Record the demo video (PRD §22) | No | Phase 8 | Open |
