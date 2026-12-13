# CLAUDE.md — Earshot

> Single rules file for every agent. Point to PRD sections, don't copy them.
> Codex reads AGENTS.md by default, so start Codex prompts with "Read CLAUDE.md and PRD.md first."

## 1. What this is

**Earshot** — an audio-first, blind-first trading app on Solana: hear and trade tokenized stocks, treasuries, gold and crypto by voice, with every deal read back before you sign. Also: hear your wallet, any token's chart and market moves.
Tagline: **Hear the market.**
Hackathon: Long Tail (CoinGecko API × Superteam, Solana) — Consumer Apps track. Official deadline: **16 Dec 2026, 00:59 WAT** (15 Dec 23:59 UTC). **Internal cutoff: 15 Dec 2026, 18:00 WAT.**

Memorable flow: `LISTEN → UNDERSTAND → DECIDE → HEAR IT BACK → CONFIRM TWICE`
Core guarantee: **Nothing leaves your wallet until you have heard the full deal and said yes twice.**

## 2. Source of truth

One source of truth for requirements: **`PRD.md`**. Read in this order before any work:
1. `PRD.md` — the section for the active phase (PRD §27) plus §10, §11.
2. `PROJECT_STATE.md` — what is actually done right now.
3. The code. The repo is the final truth for what exists.

Rules:
- Cite the PRD section you are building against. Never re-derive requirements from memory.
- **The PRD is corrected by evidence.** If CoinGecko, Jupiter, Solana or a library behaves differently from the PRD, fix the PRD, log it in PRD §16 with raw evidence (versions, response shape), then continue.
- If a request conflicts with the PRD, update the PRD first. Never silently change scope.

## 3. Resolved decisions — do not re-litigate

See **PRD §16**. Key ones: no AI/LLM in the money path; keyboard is primary, voice required but never the only way; agents never deploy; no invented testimonials.

## 4. Commands

Run from the repo root. Phase 0 creates these scripts; keep this list in sync with `package.json`.

```bash
npm install                 # install all workspaces
npm run dev                 # client + server locally
npm test                    # all tests (Vitest)
npm run lint                # ESLint, zero warnings
npm run build               # production build of client + server check
npm run verify              # lint + test + build — THE gate
npm run check:providers     # Gate 0: calls each provider once, prints pass/fail (never prints secrets)
```

## 5. Scope

- Feature list and priorities: **PRD §10** and **§26** (F1–F10 + Try-it = P0; F11–F13 = P1).
- Screens: **PRD §21** (Listen, Markets, Trade, Car, Settings + `/try` and `/docs`). Endpoints: **PRD §14**. Nothing extra.
- New ideas go to `ROADMAP.md`, never into the build.
- One feature that fully works beats two half-features. Build each feature small first, then improve.

## 6. Invariants

All in **PRD §11** (INV-1 to INV-10, trade state machine, error codes, voice grammar). Always:
- **Fail closed.** Unknown price → "price unavailable". Unknown command → ask. Never guess.
- Money in integer base units (BigInt). No floats in swap/order math.
- **INV-2:** no wallet request without full read-back + two confirmations + quote younger than 30 s.
- **INV-3:** the voice parser is deterministic. No LLM. Low confidence on money values → ask again.
- **INV-5:** provider keys only on the server. The client only calls the Earshot API.
- **INV-6:** screen reader mode never calls `speechSynthesis`; announcements go to ARIA live regions.
- **INV-8:** never ask for, receive or store private keys or seed phrases.
- **Multi-user (INV-10):** Earshot serves many users. Private data is keyed by the signed-in wallet taken from the session — never from a URL or body. Provider caches are shared by token, never per user. Test cross-user access on every private route.
- Structured errors only: `{ code, message, retryable, nextAction }`. No swallowed errors.

## 7. Honesty rules (these ARE the product)

- Never fabricate prices, balances, transactions, test counts, screenshots, users or testimonials.
- No invented blind users or quotes anywhere — README, UI, video script. State plainly: "Designed from published research with blind users. Not yet tested with blind users."
- Banner must match reality: `REAL · SOLANA MAINNET` or `TRY IT · READ-ONLY`.
- Test fixtures live only in tests, never shown in the app.
- Every screen showing price data shows **"Data by CoinGecko API"** (hackathon rule).
- Report test counts only after they pass. Label targets as targets until measured.
- Keep `REAL_VS_MOCKED.md`, PRD §17, the UI and the README in agreement.

## 8. Framework gotchas (check installed versions first)

- Confirm every CoinGecko and Jupiter endpoint against current docs before coding (docs.coingecko.com, developers.jup.ag). Log differences in PRD §16.
- CoinGecko: Pro base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`; demo base `https://api.coingecko.com/api/v3`, header `x-cg-demo-api-key`. Some onchain endpoints (token OHLCV) are paid-plan only. Onchain OHLCV max 6-month range per call.
- Jupiter: base `https://api.jup.ag`, header `x-api-key`. Free tier = 1 request/second. Trigger v2 needs a wallet-signed challenge (JWT) **and** the API key; minimum order ≈ 10 USD.
- Solana tokens: read **both** Token and Token-2022 programs (xStocks are Token-2022).
- Web Speech: `SpeechRecognition` works in Chrome/Edge/Safari (prefixed `webkitSpeechRecognition`), not Firefox; it needs network. `speechSynthesis` voices load async (`voiceschanged`).
- Web Audio: an `AudioContext` must be created/resumed after a user gesture.
- Vite: `VITE_` env vars ship to the browser — never put secrets in them.
- React 19 (if installed): no `Date.now()` / `Math.random()` during render.
- Express 5 (if installed): async errors reach the error handler automatically; check the major version.

## 9. Code quality

- No comments. Names and structure explain the code.
- Small, single-purpose files; split past ~200 lines.
- Pure core (`client/src/core/*`: parser, sonify, trade state machine, text builders), effects at the edges (audio, speech, network).
- No dead code, no TODOs, no magic numbers (constants in config files).
- Plain CSS. **No Tailwind.**
- Pin dependency versions exactly. Avoid unnecessary dependencies.
- Preserve working behaviour. Never rebuild a completed phase.
- Zero lint warnings. Tests for every pure-core unit, every invariant, every error code path.

## 10. Phase workflow — continuous build (cloud)

The agent works in a cloud environment and builds **continuously**, one phase at a time, in PRD §27 order.

**For each phase:**
1. Name the phase, list its acceptance criteria (PRD §27), inspect current code, plan the smallest change.
2. Build only that phase.
3. Verify: run `npm run verify` and read the real output (don't pipe to `tail` — it hides the exit code). Check accessibility with axe tests. Take a 390px screenshot if a browser is available.
4. If the phase **matches the PRD acceptance criteria**: update `PROJECT_STATE.md`, commit, push (§13), then **start the next phase immediately** without waiting.
5. If it does not match: fix it. Never move on with a failing phase. Never mark Done what wasn't verified.

**Stop ONLY when you need Adesope to do something you cannot do.** Examples: missing env var / API key, a choice only he can make (PRD §33), a real-money wallet action, a manual screen-reader test, deployment.
- Before stopping, check whether the task is **blocking**. If you can keep building other phases without it, add it to `PROJECT_STATE.md` §11 "Manual tasks for Adesope" and continue.
- When you must stop, give a **very simple guide**: numbered steps, plain words, exact links, exact names of env vars, what to paste where, and what to tell you when done. No jargon.

**Phase report** (written into `PROJECT_STATE.md` build log, short): files changed, tests run and real results, manual tasks added, limitations, next phase.

## 11. Demo and recording

- Demo script: **PRD §22**. Adesope records; tell him in the manual task list when an act is ready to record.
- Keep `/try` (Try-it mode) working at all times — judges use it.
- Keep the safety lab (PRD §18) working at all times.
- Fixture checks (PRD §19) must always produce their exact expected output.

## 12. Models and review checkpoints

- Orchestrator: Opus 5.5 (Medium). Default sub-agent / implementation: Sonnet 5.5 (High). Use Opus for architecture choices, hard bugs and reviews.
- Run an Opus review before continuing at: **Checkpoint A** (after Phase 1), **Checkpoint B** (after Phase 5), **Checkpoint C** (after Phase 8). Fix what the review finds, then continue. These are not stops for Adesope.

## 13. Git

- Commit and push to `main` **after each phase that passes** its acceptance criteria and `npm run verify`. This is Adesope's standing instruction for this project.
- Plain conventional messages: `feat(phase-2): hear a chart`, `fix:`, `docs:`, `test:`.
- Never commit secrets or `.env` files. `.env.example` only, with names and no values.
- Never force-push, rewrite history or use destructive git commands.
- Report the commit hash in `PROJECT_STATE.md`.

## 14. Deployment

- **Agents never deploy.** Adesope deploys. Prepare config files (e.g. `vercel.json` for the client, `render.yaml` for the server) and a simple deploy guide in the manual task list.

## 15. Deadline discipline

- After the internal cutoff (15 Dec 18:00 WAT): no new features — only broken links, README, secret removal, final checks.
- After the official deadline: no feature commits.

## 16. Definition of done

A phase is done when its PRD §27 acceptance criteria pass, `npm run verify` passes, `PROJECT_STATE.md` is updated, and the commit is pushed. Project checklist: **PRD §30**.
