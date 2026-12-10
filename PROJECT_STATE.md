# PROJECT_STATE — Earshot

> Where the project actually stands right now. A progress log, not requirements (those live in `PRD.md`).
> Update at the end of every phase, before committing. Only write what was verified.
> If this file and the repo disagree, the repo wins. Fix this file.

**Last updated:** 2026-12-10 · **By:** Claude (Phase 0) · **Commit:** see build log

---

## 1. Right now

- **Active phase:** Phase 1 — Users + F1 Hear wallet + F2 modes + Try-it (PRD §27)
- **Status:** In progress
- **Next step:** MongoDB connection, Sign in with Solana, `/v1/wallet/:address`, `/try`
- **Blocked by:** nothing. `SESSION_SECRET` and `CLIENT_ORIGIN` are not set in the cloud env (§11 task 9); tests and local dev use generated values.

## 2. Phase tracker

| Phase (PRD §27) | Status | Verified on | Commit | Review checkpoint |
|---|---|---|---|---|
| 0 — Foundation + Gate 0 | Done | 2026-12-10 | see build log | — |
| 1 — Users (Sign in with Solana) + F1 Hear wallet + F2 modes + Try-it | In progress | | | A |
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
| Full gate | `npm run verify` | Pass (exit 0) | 2026-12-10 |
| Tests | `npm test` | 78 passed (server 35, client 43) | 2026-12-10 |
| Lint | `npm run lint` | 0 errors, 0 warnings; Prettier clean | 2026-12-10 |
| Build | `npm run build` | Pass | 2026-12-10 |
| Accessibility (axe) | in `npm test` + Chromium axe at 390px | 0 critical/serious (jsdom, all 5 routes); 0 violations of any level in Chromium (light + dark, `/`, `/try`, `/settings`) | 2026-12-10 |
| UI at 390px | Playwright screenshot | No horizontal overflow; skip link visible on focus | 2026-12-10 |
| Fixture checks (PRD §19) | `npm test` | Not built yet (Phase 2/4/5) | — |
| Providers (Gate 0) | `npm run check:providers` | Items 1–2 pass; token OHLCV needs paid plan, pool OHLCV fallback passes (PRD §16) | 2026-12-10 |

## 4. What works (verified)

- Monorepo (`client/`, `server/`, npm workspaces); `npm run verify` gate.
- Express 5 API with `GET /health` (`{ ok, providers }`, never returns secrets), CORS locked to `CLIENT_ORIGIN`, structured error envelope for all PRD §11.2 codes, fail-closed error handler.
- React 19 app shell: skip link, banner (`REAL · SOLANA MAINNET` / `TRY IT · READ-ONLY` on `/try`), main menu for the 4 screens + `/try`, focus moves to the new heading on navigation, "Data by CoinGecko API" footer on every screen.
- Announcer: screen reader mode writes only to ARIA live regions (INV-6); built-in voice mode queues speech without overlap; Escape stops speech.
- Keyboard shortcuts from PRD §11.3 + `?` help panel (spoken list); unbuilt features say "… is not built yet."
- Speech mode switch saved in the browser.
- `npm run check:providers` (Gate 0).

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

- CoinGecko token OHLCV needs the paid plan; charts will use top-pool OHLCV on the demo key (PRD §16).
- Speech mode is browser-only until Phase 1 saves it per signed-in user.

## 9. Handoff notes

- **Read first:** `CLAUDE.md`, PRD §27 for the active phase, then this file.
- **Branch:** `main` · **Uncommitted work:** none
- **Env vars needed (names only):** `COINGECKO_API_KEY`, `COINGECKO_API_TIER`, `SOLANA_RPC_URL`, `JUPITER_API_KEY`, `MONGODB_URI`, `SESSION_SECRET`, `CLIENT_ORIGIN`, `DEMO_WALLET_ADDRESS`, `PORT`, `VITE_API_URL`, `VITE_SOLANA_RPC_URL`
- **Watch out for:** CLAUDE.md §8 gotchas.

## 10. Build log

Newest first.

- **2026-12-10 — Phase 0 done.** Files: root `package.json`, `eslint.config.js`, `.prettierrc.json`, `.env.example`, `client/` (shell, announcer, shortcuts, screens, styles), `server/` (app, config, errors, health route, CORS, error handler, `scripts/check-providers.js`). Tests: 78 passed (server 35, client 43), `npm run verify` exit 0, axe clean in jsdom and Chromium at 390px. Gate 0 evidence in PRD §16. Manual task added: #9. Limitation: token OHLCV is paid-only. Next: Phase 1.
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
| 9 | Add `SESSION_SECRET` (any long random string, e.g. from `openssl rand -hex 32`) and `CLIENT_ORIGIN` (the deployed client URL) to the cloud env and the deploy host | No (local dev/tests generate their own) | Deploy | Open |
| 10 | Swap the CoinGecko demo key for the hackathon Pro key (`COINGECKO_API_TIER=pro`) — unlocks token OHLCV | No (pool OHLCV fallback works) | Phase 2 | Open |
