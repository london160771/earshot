# PRD — Earshot

**Hear the market.**

| | |
|---|---|
| **Status** | Final — build against this |
| **Version** | 1.0 |
| **Date** | 2026-12-09 |
| **Owner** | Adesope (Ayyoweb3) |
| **Hackathon / track** | Long Tail: a CoinGecko API Hackathon on Solana (CoinGecko API × Superteam) — **Consumer Apps** track |
| **Official deadline** | 15 Dec 2026, 23:59 UTC = **16 Dec 2026, 00:59 WAT** |
| **Internal cutoff** | **15 Dec 2026, 18:00 WAT** |
| **Results** | 22 Dec 2026 |
| **Links** | Repo: https://github.com/london160771/earshot · Live: [ ] · Video: [ ] · Try it: [ ] |

> **This file is the only source of truth for requirements.** Agents read the relevant section before building and cite it (e.g. "PRD §11"). The PRD is corrected by evidence: when reality disagrees, fix this file and log it in §16.
> Use simple words. Every section must be specific enough to build and test against.

---

## 1. One-line definition

Earshot is an audio-first trading app on Solana. Hear and trade tokenized stocks, treasuries, gold and crypto by voice, with every deal read back before you sign.

Built blind-first: blind and low-vision people — and anyone who doesn't want to stare at charts — can **hear** any asset's price, how far it is from its average tokenized price and how much liquidity it has, hear their wallet and any token's chart, and trade by voice, instead of depending on screens, charts and pop-ups they can't see or don't want to watch. (Repositioned 13 Dec 2026 from "audio-first Solana wallet companion"; see §16.)

**Memorable flow (use it everywhere — code, UI, README, video):**

```
LISTEN → UNDERSTAND → DECIDE → HEAR IT BACK → CONFIRM TWICE
```

**Core guarantee:** **Nothing leaves your wallet until you have heard the full deal and said yes twice.**

**Earshot is a multi-user product.** Anyone, anywhere, signs in with their own Solana wallet and gets their own watchlist, sound settings, alerts, Morning Earful streak and orders. No user can see or change another user's data. Try-it mode is only a no-signup door for first-time visitors and judges — not the product.

---

## 2. The story (the video's spine)

**One line:** Crypto promised money for everyone, then built it for people who can see. Earshot lets you hear the market instead.

- **Act 1 — The promise.** Crypto's pitch is "no gatekeepers, open to anyone."
- **Act 2 — The quiet betrayal.** The biggest gatekeeper is the screen. Prices are charts. Wallets are unlabelled buttons. Every signature is a pop-up you must *see* to trust. There are about 43 million blind and 295 million severely visually impaired people worldwide (source 1). An accessibility tester found major blockers in just about every bitcoin wallet they tested in 2025 (source 2). University research found the same in MetaMask (source 3).
- **Act 3 — The twist.** Sighted traders are trapped by the same screen in a different way: chained to charts, refreshing, missing moves when they look away. **The screen is the problem for everyone. For some it's a wall. For others it's a leash.**
- **Act 3b — The new market.** Stocks, gold and US treasuries now trade on Solana around the clock as tokens. Each one is still a chart and a pop-up, and the same stock can have several tokens, some with almost no liquidity.
- **Act 4 — The answer.** Earshot turns the market into sound — crypto and the real world. Say "check NVIDIA" and hear its price, how far it is from its average tokenized price and its liquidity; say "buy 5 dollars of NVIDIA" and hear the full deal before your wallet opens. Your wallet speaks. Charts become melodies. Each token you watch gets its own sound. Trades are read back in plain words before you sign. Built blind-first, useful for everyone. **For those locked out: a way in. For those chained in: a way out.**
- **Close.** "Crypto said it was for everyone. We're making that true, one sound at a time."

**Video opening (first 10 seconds):** black screen → Earshot speaks the wallet summary → BONK's week plays as a melody that rises then drops → text: "You just read a chart without seeing one." → title "Earshot. Hear the market."

**Story honesty rules (binding):**
- No invented blind user, quote or testimonial. Use only the sourced facts below.
- Say plainly: "Designed from published research with blind users. Not yet tested with blind users — that is our next step."
- Founder's personal reason: [ ] — only if true, supplied by Adesope.

**Sources:**
1. crypto.news — "Crypto claims to be inclusive. Not for visually impaired, as it turns out" — https://crypto.news/crypto-claims-to-be-inclusive-not-for-visually-impaired-as-it-turns-out/
2. WebAIM mailing list, 2025 wallet testing — https://webaim.org/discussion/mail_message?id=50909
3. Zhou et al., "Iterative Design of An Accessible Crypto Wallet for Blind Users", USENIX SOUPS 2023 — https://www.usenix.org/conference/soups2023/presentation/zhou

---

## 3. Problem

**Tiny scenario:** A blind user holds SOL and BONK in Phantom. To check what BONK did this week, they need a chart. Their screen reader says "image" or "graphic". To swap, they press buttons that may be read only as "button", then a signing pop-up appears that they must trust without fully hearing it. One wrong amount is permanent.

**Why it happens:** Crypto apps were designed visual-first. Prices are shown as charts, controls are often unlabelled, and the most important moment — signing — happens in a pop-up the app does not control.

**Who feels it and how often:**
- Blind and low-vision people: every time they want to use crypto.
- Sighted crypto users: every day — they watch charts for hours and miss moves when they look away (driving, cooking, gym, working).

---

## 4. Insight and core guarantee

**Insight:** We cannot make every wallet pop-up accessible. But we can guarantee the user has **heard the full deal in plain words and confirmed it twice before the pop-up ever opens.**

**Core guarantee:** **No transaction request reaches the wallet unless the full read-back was announced and two separate confirmations were given within the quote's lifetime.** (INV-2)

---

## 5. The gap

**Ecosystem today:**
- Voice trading on Solana exists: Sola AI, Wally, Dexter (AI voice assistants for swaps).
- Taktile: a screenless Solana hardware wallet with a voice-first web app (devnet, hardware).
- Spoken price alerts exist (Crypto Voice iOS app). Personal audio portfolio recaps exist (Delta "Daily Recap").
- Market sonification exists for sighted traders (Confrontational Meditation); TradFi has accessible audio charts (Yahoo Finance, Chart2Music).

**What's missing:** a **blind-first**, audio-first place to find and trade tokenized stocks, treasuries, gold and crypto on Solana, where the market is **heard** — fair-price and liquidity checks spoken before every real-world-asset trade — chart melodies, per-token sounds, ambient market radio — built on long-tail CoinGecko data, with **no AI in the money path**.

| Existing project | What it owns | How Earshot differs |
|---|---|---|
| Sola AI / Wally / Dexter | AI voice commands for swaps | Earshot's voice parser is deterministic (no LLM guessing amounts); blind-first design; hearing charts, not just commands |
| Taktile | Screenless hardware wallet, voice-first | Earshot is software, works with existing wallets, mainnet, adds market listening |
| Crypto Voice (iOS) | Spoken price alerts | Earshot uses sound identities per token + your own Solana wallet + trading |
| Delta Daily Recap | AI portfolio podcast | Earshot's brief is built from live data with no AI, for Solana wallets |
| Confrontational Meditation | Market sonification for traders | Earshot ties sound to *your* wallet, is accessible-first, and adds safe actions |

**We must not be:** another AI chatbot wallet, another dashboard, another "swap by voice" demo.
Positioning, never insults.

---

## 6. Users and jobs to be done

| User | Needs | Success looks like |
|---|---|---|
| Anyone wanting stocks, gold or treasuries on Solana | Find the right token for a real-world asset, know it is fairly priced and liquid, buy it safely | Hears "check NVIDIA", buys with a read-back that names issuer, price gap and liquidity |
| Blind / low-vision crypto user | Know what they hold, follow prices, trade safely, using a screen reader or voice | Completes "hear wallet → hear chart → safe swap" with no sight |
| Sighted crypto user (daily) | Follow wallet and market without staring at charts | Opens Earshot daily for the brief, leaves alerts/radio running |
| Web2 newcomer | Understand crypto in plain words | Understands their wallet from the spoken summary alone |
| Visitor (not signed in) | Try Earshot before connecting a wallet | Listens to any public address or the demo wallet; settings kept only in their browser |
| **Judge** | No signup, fast path, honest limits, visible CoinGecko + Solana use | Reaches "hear a chart" in ≤ 60 seconds |

**Primary user story:** As a blind or low-vision person, I want to hear tokenized stocks, treasuries, gold and crypto — their price, fairness and liquidity — and trade them only after hearing the deal back, so that I can invest on my own, safely.

---

## 7. Goals and non-goals

**Goals**
- **G1 (Real):** Wallet reading, prices, charts, swaps and limit orders run for real on Solana mainnet with real CoinGecko data.
- **G2 (Accessible):** Every feature works with keyboard only and a screen reader (NVDA / VoiceOver), and passes an automated accessibility audit with zero critical issues.
- **G3 (Daily habit):** Give crypto users reasons to return daily: Morning Earful, sound alerts, Market Radio.
- **G4 (Safe):** No AI in the money path. Every transaction is read back and double-confirmed.

**Non-goals (this build will not):**
- Hold keys, custody funds, or handle seed phrases.
- Use AI/LLMs to interpret commands or decide anything.
- Ship native mobile apps (web app only; works in mobile browsers).
- Translate into other languages (English only for now).
- Support chains other than Solana.

---

## 8. Product principles

1. **Fail closed.** Unknown state is never treated as success. Unknown price = "price unavailable", never a guess.
2. **Real over mocked.** Anything mocked is labelled (§17).
3. **Hear it before you sign it.** Read-back always comes before any wallet request.
4. **No guessing in the money path.** If the voice parser is unsure of any value, it asks; it never fills in a guess.
5. **Blind-first, useful for all.** Design for screen readers first; sighted convenience follows.
6. **Calm, plain language.** No jargon in spoken output. Short sentences. Numbers rounded for speech, exact on request.

---

## 9. Core flow and user journeys

**End-to-end flow:**
1. User opens Earshot and either pastes a wallet address (read-only) or connects a wallet.
2. Earshot reads holdings from Solana and prices from CoinGecko, then announces a summary.
3. User asks for a chart ("Play BONK's week" or key C) and hears a melody + spoken summary.
4. User asks to trade ("Swap 1 SOL to USDC"); Earshot gets a Jupiter quote and reads it back.
5. User confirms twice; only then does the wallet sign request open.
6. Earshot announces the result with the transaction signature, readable on request.

**Journey A — happy path (blind user, screen reader mode):**
Open app → screen reader hears "Earshot. Press W to hear your wallet" → connect wallet → W → summary announced via live region → C, choose BONK, week → melody plays, summary announced → S → "Swap 1 SOL to USDC" → read-back announced → Enter, Enter → wallet pop-up → signed → "Swap done. You received 141.2 USDC. Press T to hear the transaction ID."

**Journey B — safety path:** "Swap 10 SOL to USDC" with 1 SOL held → "You only have 1 SOL. Nothing was sent." (`insufficient_balance`). Speech heard "fifteen" with low confidence → "I heard 15 SOL. I'm not sure. Please say the amount again." Price impact over 5% → extra warning and a third confirmation.

**Journey C — recovery:** User says "cancel" or presses Escape at any point before signing → everything stops, "Cancelled. Nothing was sent." A quote older than 30 seconds is never used → re-quote and read back again (`quote_expired`). Open limit orders can be heard and cancelled by voice.

**Journey D — daily sighted user:** Opens Earshot in the morning → Morning Earful plays (60 s) → leaves tab open with sound alerts on → hears a rising chime when WIF jumps → says "Play WIF's day".

---

## 10. Functional requirements

Feature numbers match the agreed list. **Must build: F1–F10. If time permits: F11–F13.**

| ID | Pri | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-USR-001 | P0 | Sign in with Solana: user signs a one-time message (no transaction, no fee) to prove they own the wallet; server issues a session. | Each user's watchlist, settings, streak and orders are stored under their wallet. Requests for another wallet's private data → `not_authorized`. Sign-out works. Visitors can listen without signing in; their settings stay in the browser only. |
| FR-USR-002 | P0 | Many users at once. | Provider responses are cached and shared across users by token (not per user); per-user rate limit on the Earshot API; shared Jupiter limit handled by a server queue with a plain "busy, try again in a moment" message (`provider_busy`). |
| FR-WAL-001 (F1) | P0 | Read a wallet by pasted address (read-only) or by connected wallet. | Holdings list shows SOL + SPL tokens (Token and Token-2022 programs) with balances. Invalid address → `invalid_address`. |
| FR-WAL-002 (F1) | P0 | Price every holding with CoinGecko and announce a spoken summary. | Summary includes token count, total USD value, and top movers (24h). Tokens without a CoinGecko price are named and announced as "price unavailable". |
| FR-A11Y-001 (F2) | P0 | Two speech modes: **Screen reader mode** (announcements via ARIA live regions only) and **Built-in voice mode** (app speaks with speech synthesis). | Mode switch persists. In screen reader mode, the app never calls speech synthesis (INV-6). |
| FR-A11Y-002 (F2) | P0 | Keyboard-first controls with single-key shortcuts and a spoken help list. | Every action reachable by keyboard; `?` / "help" lists shortcuts; visible focus rings; skip link; no keyboard traps. |
| FR-A11Y-003 (F2) | P0 | Low-vision design: large text, high contrast, respects reduced motion and system dark/light mode. | Automated audit (axe) reports zero critical/serious issues on every screen. |
| FR-CHT-001 (F3) | P0 | Play any token's chart (day/week/month) as a melody from CoinGecko OHLCV. | Pitch follows price; a distinct "ding" marks highest and lowest points; playback ≤ 8 s; deterministic output for the same data (tested). |
| FR-CHT-002 (F3) | P0 | Spoken chart summary after every melody. | Says change %, high, low and when they happened, e.g. "Up 12% this week. Lowest on Tuesday." |
| FR-ALR-001 (F4) | P0 | Watchlist with a unique sound identity per token; sound alert when a token moves past a threshold. | Each token gets a distinct timbre/pitch; rising chime for up-move, low thud for down-move; default threshold 3% in 15 min (configurable); works while the tab is in the background; screen reader mode also announces the alert in text. |
| FR-VOC-001 (F5) | P0 | Deterministic voice commands (no LLM) covering every feature. | Grammar in §11.3; unknown phrase → "I didn't get that. Say help."; low-confidence amounts or tokens are never used without re-asking (INV-3). Keyboard works when voice is unavailable. |
| FR-SWP-001 (F6) | P0 | Swap via Jupiter Swap API with full read-back and double confirmation before the wallet request. | Read-back states: amount in, its USD value, estimated amount out, price impact, fee, slippage. Two separate confirmations required (INV-2). Quote expires after 30 s. |
| FR-SWP-002 (F6) | P0 | Announce the swap result. | Success → amount received + transaction signature available on request; failure → stable error code + plain sentence. |
| FR-BRF-001 (F7) | P0 | Morning Earful: a ≤ 60 s spoken brief built from live data (no AI). | Covers wallet change since last brief, watchlist moves, top 3 Solana movers from CoinGecko trending pools; daily streak counter. |
| FR-RAD-001 (F8) | P0 | Market Radio: continuous ambient audio that follows the user's portfolio or the Solana market live. | Calm when prices are flat, more intense when they move; start/stop by key or voice; volume control; never blocks other audio announcements. |
| FR-CAR-001 (F9) | P0 | Car/gym mode: one large button (push-to-talk) and voice-only operation. | Single full-screen button, high contrast, all features reachable by voice; swaps still need two confirmations. |
| FR-LIM-001 (F10) | P0 | Voice limit orders via Jupiter Trigger API. | "Sell my WIF if it hits 3 dollars" → read-back → double confirm → order created; list and cancel orders by voice; announce when an order fills; orders under the Jupiter minimum → `order_below_minimum`. |
| FR-SHR-001 (F11) | P1 | Share the sound: export a token's chart melody as a short audio clip + cover card. | Downloadable audio file + image; works for any token with chart data. |
| FR-ASK-001 (F12) | P1 | Ask your wallet: fixed questions answered from wallet data. | "What's my best token this week?", "What did I swap yesterday?" answered from real data; unknown question → help. |
| FR-NPR-001 (F13) | P1 | New pool radar: spoken news when new Solana pools appear (CoinGecko new pools). | Announces name, liquidity, age; no buy button inside the radar. |
| FR-TRY-001 | P0 | "Try it" mode for judges and visitors: no signup, no wallet. | One click loads the demo wallet (`DEMO_WALLET_ADDRESS`, read-only); every listening feature works; swap shows a real quote and read-back, then explains signing needs a connected wallet. |
| FR-TRY-002 | P0 | Paste or say any Solana wallet address in Try-it mode. | Any valid public address loads read-only with the same listening features; invalid → `invalid_address`; the pasted address is never saved on the server; "Back to demo wallet" option always available. |
| FR-RWA-001 (F14) | P0 (added 12 Dec) | Stocks and real-world assets: a curated list of Solana tokenized stocks, ETFs, gold and treasuries, each with its live onchain price, its price against a reference, its liquidity and 24h volume. | List and one-asset detail by panel, key T and voice ("stocks", "check NVIDIA"). The reference is CoinGecko's average tokenized price for that asset across chains and issuers (stocks, ETFs, gold) or CoinGecko's coin price (treasuries), always named as "average tokenized price", never as the exchange price. Missing price, reference or liquidity is said as unavailable. Stocks and ETFs say when the US market is closed. A one-line issuer disclosure is shown and said once. |
| FR-RWA-002 (F14) | P0 (added 12 Dec) | Trade them through the safe swap flow. | "buy 5 dollars of NVIDIA" resolves to the curated mint (INV-9). The read-back names the issuer; when every check passes it says "fair price, enough liquidity" (a 2–5% gap is named) and shows the reference gap, liquidity and the trade's share of the biggest pool on screen; when any check fails it reads each of them in full after the warning (changed 14 Dec, §16). Gap over 2% → warning; gap over 5%, liquidity under $50k, trade over 2% of the biggest pool, or any of these unknown → warning and a third confirmation (same rule as high price impact). Everything else in INV-2 is unchanged. |

---

## 11. Domain rules and invariants

- **INV-1 Money math:** token amounts are integers in base units (BigInt) in all swap/order math. Display values are derived at the edge. No floats in money math.
- **INV-2 Hear it before you sign it:** no transaction is passed to the wallet unless (a) the full read-back was announced, (b) two separate confirmations were received after it, (c) the quote is younger than 30 s. For swaps, the last confirmation fetches a fresh quote; it is used only if it is the same deal, not newly high-impact, and its minimum output is no more than 0.5% below the minimum that was read back. Otherwise the new quote is read back in full and two new confirmations are needed. Any break resets the flow.
- **INV-3 No guessing:** the voice parser is deterministic. If any amount, token or price is missing, ambiguous or below the speech-confidence threshold (default 0.75), Earshot asks again. It never fills a value in.
- **INV-4 No guessed prices:** if CoinGecko has no price, say "price unavailable". Never estimate, never reuse a stale price older than 5 minutes without saying its age.
- **INV-5 Keys server-side:** CoinGecko, Jupiter, RPC and database credentials live only on the server. The client calls the Earshot server, never the providers directly.
- **INV-6 One voice at a time:** in screen reader mode the app never uses speech synthesis; all output goes through ARIA live regions. In built-in voice mode, announcements queue; they never overlap.
- **INV-7 Fully operable without sight:** every control has an accessible name, is keyboard reachable, and has a voice command.
- **INV-8 No custody:** the server never receives, stores or asks for private keys or seed phrases. All signing happens in the user's wallet.
- **INV-9 Token identity by mint:** tokens are identified by mint address, never by symbol alone. If a spoken symbol matches more than one mint, Earshot reads the options and asks.
- **INV-10 Own data only:** private data (watchlist, settings, streak, orders) is read and written only through the signed-in session. The wallet comes from the session, never from a URL or request body. Sign-in challenges are single-use and expire in 5 minutes (no replay).

### 11.1 Trade state machine

`IDLE → PARSED → QUOTED → READ_BACK → CONFIRM_1 → CONFIRM_2 → SIGNING → SUBMITTED → {DONE | FAILED}`
`Any state before SIGNING → CANCELLED` (Escape / "cancel"). Quote age > 30 s in READ_BACK/CONFIRM_* → back to QUOTED with a new quote (swaps: > 120 s, because the last confirm always fetches a fresh quote; `REFRESHED` keeps CONFIRM_2 with the fresh quote, `PRICE_MOVED` goes back to QUOTED). Illegal transitions throw. Every transition is logged (no secrets in logs).

### 11.2 Error codes

Every error is `{ code, message, retryable, nextAction }`. `message` is one plain spoken sentence.

| Code | When | Retryable | Next action |
|---|---|---|---|
| `invalid_address` | Pasted text is not a Solana address | no | Paste or say the address again |
| `rpc_unavailable` | Solana RPC fails or times out | yes | Try again in a moment |
| `price_unavailable` | CoinGecko has no price for a token | no | Hear other tokens; this one is unpriced |
| `chart_unavailable` | No OHLCV data for the token/timeframe | no | Try another timeframe |
| `provider_unavailable` | CoinGecko/Jupiter error or rate limit | yes | Try again in a moment |
| `command_not_understood` | Voice/typed phrase not in grammar | no | Say "help" |
| `low_confidence` | Speech confidence under threshold for a money value | no | Repeat the amount |
| `ambiguous_token` | Symbol matches more than one mint | no | Choose from the options read out |
| `unknown_token` | Symbol/mint not found | no | Say the token again or paste its mint |
| `insufficient_balance` | Amount in > balance (minus fee reserve) | no | Say a smaller amount |
| `quote_expired` | Quote older than 30 s at confirm time | yes | New quote is read back |
| `high_price_impact` | Price impact > 5% | no | Confirm a third time or cancel |
| `user_cancelled` | Escape / "cancel" | no | — |
| `wallet_rejected` | User rejected in wallet | no | Start again if wanted |
| `wallet_not_connected` | Action needs a wallet | no | Connect a wallet (press K) |
| `swap_failed` | Execution failed on-chain | yes | Hear details; try again |
| `order_below_minimum` | Limit order under Jupiter minimum | no | Increase the amount |
| `auth_failed` | Trigger API auth challenge failed | yes | Sign the login message again |
| `storage_unavailable` | Database unreachable | yes | Feature paused; listening still works |
| `not_signed_in` | Private feature used without a session | no | Sign in with your wallet (press K) |
| `not_authorized` | Request touches another user's data | no | — |
| `challenge_expired` | Sign-in message older than 5 min or already used | yes | Sign in again |
| `provider_busy` | Shared provider limit reached | yes | Try again in a moment |
| `rate_limited` | User sent too many requests | yes | Wait a few seconds |

### 11.3 Voice / keyboard grammar (deterministic)

| Intent | Example phrases | Key |
|---|---|---|
| wallet.read | "read my wallet", "how much is my BONK worth" | W |
| chart.play | "play BONK's week", "play SOL day", "chart JUP month" | C |
| chart.compare | "compare SOL and JUP" | — |
| swap.start | "swap 1 SOL to USDC", "buy 10 dollars of WIF", "sell half my BONK" | S |
| order.create | "sell my WIF if it hits 3 dollars", "buy SOL if it drops to 120" | L |
| order.list / order.cancel | "read my orders", "cancel order 2" | O |
| watch.add / watch.remove | "watch BONK", "stop watching BONK" | A |
| alerts.toggle | "alerts on", "alerts off" | — |
| radio.toggle | "radio on", "radio off", "radio market", "radio wallet" | R |
| brief.play | "morning brief", "play my earful" | B |
| ask.ranking / ask.largest / ask.swaps (F12) | "what's my best token this week", "what's my worst token today", "what's my biggest holding", "what did I swap yesterday"; any other question → the list of questions | — |
| pools.toggle / pools.read (F13) | "pool radar on", "pool radar off", "any new pools" | — |
| share.sound / share.cover (F11) | "save the sound", "share the sound", "save the cover" | — |
| rwa.list / rwa.check (F14) | "stocks", "real world assets", "check NVIDIA", "tell me about gold" | T |
| car.toggle | "car mode", "exit car mode" | M |
| control | "repeat", "slower", "faster", "stop", "cancel", "confirm", "help" | Space / Esc / Enter / ? |

Amounts: digits and spoken numbers ("one point five", "half", "all", "ten dollars of"). Unknown → `command_not_understood`.

---

## 12. Non-functional requirements

- **Security:** keys server-side (INV-5); input validation on every endpoint (addresses, mints, amounts); CORS locked to the client origin; rate limiting on the Earshot API; no secrets in logs.
- **Multi-user:** stateless API servers (sessions in signed HTTP-only cookies or tokens checked against the DB), so more server instances can be added; no per-user state in server memory except shared caches.
- **Reliability:** server caches CoinGecko responses shared across all users (prices 30 s, OHLCV 5 min, trending 5 min) to stay within rate limits; price polling for alerts is batched by token across all users (one request per token set, not per user); graceful `provider_unavailable` on failure.
- **Provider limits with many users:** Jupiter free tier is 1 request/second for the whole app; the server queues Jupiter calls and returns `provider_busy` when the queue is full. Moving to a paid Jupiter tier is the scale-up path (logged in ROADMAP).
- **Performance (targets until measured):** wallet summary ready ≤ 3 s; chart melody starts ≤ 2 s after command.
- **Accessibility:** WCAG 2.2 AA target; tested with NVDA + Chrome and VoiceOver + Safari (manual, by Adesope); automated axe audit in tests; works at 390px.
- **Browser support:** Chrome/Edge and Safari (voice input works there); Firefox works with keyboard only (voice input not supported — say so in UI).
- **Setup:** clean clone to running in ≤ 5 minutes with the env vars in §13.

---

## 13. Architecture

```
[React client]  → [Earshot API (Express)] → [CoinGecko Pro API]
  speech/audio                             → [Solana RPC]
  wallet adapter                           → [Jupiter Swap + Trigger APIs]
  (signs in user's wallet)                 → [MongoDB Atlas]
```

- **Stack:** React + Vite (client), Node + Express (server), MongoDB Atlas (watchlists, sound settings, brief history/streak, limit-order records). Plain CSS (no Tailwind). Solana wallet adapter (Wallet Standard: Phantom, Solflare, Backpack). Web Speech API (speech synthesis + recognition), Web Audio API (melodies, alerts, radio).
- **Monorepo layout:** `client/`, `server/`, root `package.json` with npm workspaces.
- **Components (one job each):**
  - `server/src/providers/coingecko.js` — all CoinGecko calls + caching.
  - `server/src/providers/solana.js` — holdings via RPC.
  - `server/src/providers/jupiter.js` — swap quotes/execution, trigger orders.
  - `server/src/routes/*` — thin HTTP layer.
  - `client/src/core/parser/` — pure deterministic command parser.
  - `client/src/core/sonify/` — pure chart → note-sequence mapping.
  - `client/src/core/trade/` — pure trade state machine (§11.1).
  - `client/src/audio/` — Web Audio playback (effects at the edge).
  - `client/src/speech/` — announcer (live region vs synthesis, INV-6), recognizer.
- **Trust boundaries:** client never holds provider keys; server never holds user keys; wallet signs.
- **Pure core, effects at the edges:** parser, sonify, trade state machine, summary/brief text builders are pure and unit-tested.

**Env vars (names only):**
`COINGECKO_API_KEY`, `COINGECKO_API_TIER` (`pro` | `demo`), `SOLANA_RPC_URL`, `JUPITER_API_KEY`, `MONGODB_URI`, `SESSION_SECRET`, `CLIENT_ORIGIN`, `DEMO_WALLET_ADDRESS`, `PORT`; `TRUST_PROXY_HOPS` (proxies in front of the API; 2 behind the Vercel rewrite + Render); client: `VITE_API_URL` only (`/api` when deployed). `VITE_SOLANA_RPC_URL` was dropped: the client never talks to an RPC (all chain reads go through the Earshot API; signing goes through the wallet).

---

## 14. Data model and API contract

**Collections (every private record is keyed by the signed-in wallet):**
- `users` — `wallet` (unique), `createdAt`, `lastSeenAt`.
- `challenges` — `nonce` (unique), `wallet`, `expiresAt` (TTL index), `used`.
- `sessions` — `tokenHash` (unique), `wallet`, `expiresAt` (TTL index).
- `profiles` — `wallet` (unique), `speechMode`, `voiceRate`, `alertThresholdPct`, `createdAt`.
- `watchlists` — `wallet` + `mint` (unique pair), `soundId`, `addedAt`.
- `briefs` — `wallet`, `date` (unique pair), `totalUsd`, `playedAt` → streak.
- `orders` — `wallet`, `orderId` (unique), `mintIn`, `mintOut`, `amountIn` (string base units), `triggerPrice`, `status`, `createdAt`.

**Endpoints:**

| Method | Path | Input | Output | Errors |
|---|---|---|---|---|
| GET | `/health` | — | `{ ok, providers }` | — |
| GET | `/v1/wallet/:address` | address | holdings with prices + summary data | `invalid_address`, `rpc_unavailable`, `provider_unavailable` |
| GET | `/v1/tokens/search?q=` | symbol or mint | candidate tokens (mint, name, symbol) | `unknown_token` |
| GET | `/v1/chart/:mint?range=day\|week\|month` | mint, range | OHLCV points | `chart_unavailable`, `provider_unavailable` |
| GET | `/v1/prices?mints=` | up to 30 mints | prices + changes | `provider_unavailable` |
| GET | `/v1/market/movers` | — | top Solana movers (trending pools) | `provider_unavailable` |
| POST | `/v1/auth/challenge` | wallet | one-time sign-in message (nonce, expires 5 min) | `invalid_address`, `rate_limited` |
| POST | `/v1/auth/verify` | wallet, signature, nonce | session | `challenge_expired`, `not_authorized` |
| POST | `/v1/auth/signout` | session | ok | — |
| GET/PUT | `/v1/me/profile` | session (+ settings) | profile | `not_signed_in`, `storage_unavailable` |
| GET/POST/DELETE | `/v1/me/watchlist` | session (+ mint) | watchlist | `not_signed_in`, `storage_unavailable` |
| GET/POST | `/v1/me/brief` | session | brief data + streak | `not_signed_in`, `storage_unavailable`, `provider_unavailable` |
| GET | `/v1/me/swaps?from&to` (F12, P1) | session | the user's swaps made through Earshot in a time range (≤ 31 days, max 50) | `not_signed_in`, `command_not_understood`, `storage_unavailable` |
| POST | `/v1/swap/quote` | wallet, mintIn, mintOut, amountIn | quote + unsigned tx + expiresAt | `insufficient_balance`, `provider_unavailable` |
| POST | `/v1/swap/execute` | signed tx, requestId | signature + amounts | `swap_failed`, `quote_expired` |
| POST | `/v1/me/orders/auth` | session (+ Jupiter challenge signed in wallet) | Jupiter order session | `not_signed_in`, `auth_failed` |
| GET/POST/DELETE | `/v1/me/orders` | session (+ order params) | orders | `not_signed_in`, `order_below_minimum`, `auth_failed`, `provider_busy` |
| GET | `/v1/market/new-pools` (F13, P1) | — | new Solana pools | `provider_unavailable` |
| GET | `/v1/rwa` (F14) | — | curated assets: mint, name, kind, issuer, price, reference, gap %, liquidity, 24h volume, US market open | `provider_unavailable` |
| GET | `/v1/rwa/:mint` (F14) | curated mint | one asset plus its biggest pool | `unknown_token`, `provider_unavailable` |

No extra MVP endpoints beyond this table.

---

## 15. Sponsor integration and necessity

**Why CoinGecko:** Earshot's core is "hear and trade the real world on Solana": CoinGecko's RWA endpoints give the average tokenized price for each stock, fund and gold, its coin data gives treasuries, and onchain data gives each Solana token's own price, liquidity and pools. Without CoinGecko there is no fair-price or liquidity check. Earshot is also "hear any token" — that needs prices and history for the long tail of Solana tokens, not just the top 100. CoinGecko's onchain data covers millions of tokens across DEX pools; without it, most holdings would be silent.

**Why Solana:** Earshot reads real wallets, executes real swaps and real limit orders on Solana mainnet through the user's own wallet.

| Sponsor tool | Job it does in the core path | File(s) |
|---|---|---|
| CoinGecko RWA (`/rwas/markets`, `/rwas/{id}?tokens=true`) + coin price (`/simple/price`, treasuries) | Reference price for every stock, fund, gold and treasury token; every Solana version of an asset (F14) | `server/src/providers/coingeckoRwa.js` |
| CoinGecko onchain token prices with liquidity and volume (Solana) | Wallet summary, alerts, radio, brief, RWA price and liquidity checks | `server/src/providers/coingecko.js` |
| CoinGecko token OHLCV (`/onchain/networks/solana/tokens/{address}/ohlcv/{timeframe}`, paid plan) or top-pool OHLCV (`/tokens/{address}/pools` → `/pools/{pool}/ohlcv/{timeframe}`, demo-safe) — see §16 | Chart melodies + summaries | same |
| CoinGecko trending pools (Solana) | Morning Earful movers, market radio | same |
| CoinGecko new pools (Solana) | New pool radar (F13) | same |
| CoinGecko token info / search (`/onchain/networks/solana/tokens/multi/{addresses}` for names + symbols, up to 30 per call) | Token names, symbols for speech; resolving spoken symbols | same |
| Solana RPC (`getBalance`, `getTokenAccountsByOwner` with `jsonParsed` encoding for Token + Token-2022 — see §16) | Holdings | `server/src/providers/solana.js` |
| Solana wallet adapter | Connect + sign | `client/src/wallet/` |
| Jupiter Swap API v2 (`/swap/v2/order`, `/swap/v2/execute`) | Swaps | `server/src/providers/jupiter.js` |
| Jupiter Trigger API v2 (`/trigger/v2/...`, JWT + API key) | Limit orders | same |

- Agent must confirm every endpoint path and response shape against current docs (docs.coingecko.com, developers.jup.ag) before coding it, and record any difference in §16.
- Attribution: every screen that shows price data shows **"Data by CoinGecko API"** (hackathon rule), and spoken summaries end with "Prices from CoinGecko" once per session.
- **Evaluated and rejected:** LLM-based intent parsing — rejected for the money path (INV-3). CoinGecko webhooks — not included in the hackathon key.
- **Upstream contribution:** none planned.

---

## 16. Decisions log and Gate 0

**Gate 0 — riskiest premises (checked in Phase 0, recorded here):**
1. CoinGecko hackathon key returns Solana token prices and token OHLCV for long-tail mints. *Option B:* demo key with reduced features, clearly labelled.
2. Jupiter Swap v2 order/execute works with a free key for a small mainnet swap. *Option B:* build the unsigned transaction and sign/send via RPC.
3. Wallet signing pop-up is usable with a screen reader (manual test by Adesope — see `PROJECT_STATE.md` manual tasks). *Option B:* keep Earshot's read-back + double confirm as the accessible step and say honestly that the wallet pop-up itself depends on the wallet.

**Result (2026-12-10, `npm run check:providers`, CoinGecko tier `demo`):**
- Item 1 — **PASS with a limit.** `GET /onchain/simple/networks/solana/token_price/{BONK}` → 200, `data.attributes.token_prices[mint]` is a decimal string, `h24_price_change_percentage[mint]` available with `include_24hr_price_change=true`. `GET /onchain/networks/solana/tokens/{mint}/ohlcv/{timeframe}` → **401 "exclusive to Analyst plan or above"** on the demo key. Fallback that works on demo: `GET /onchain/networks/solana/tokens/{mint}/pools` (top pool by liquidity) then `GET /onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}?token={mint}` → 200, `data.attributes.ohlcv_list` = `[unixSeconds, open, high, low, close, volumeUsd]`. Also 200 on demo: `/tokens/{mint}/info`, `/trending_pools`, `/new_pools`, `/onchain/search/pools`.
- Item 2 — **PASS (quote).** `GET https://api.jup.ag/swap/v2/order?inputMint&outputMint&amount` with `x-api-key` → 200 with `inAmount`, `outAmount`, `priceImpactPct`, `slippageBps`, `routePlan`, `feeBps` (no `taker` → quote only, no transaction). Execute needs a wallet-signed transaction: manual real-swap test by Adesope (Phase 5).
- Solana RPC (`getSlot`, `getBalance`) → 200.
- Item 3 — open, manual (PROJECT_STATE §11).

**Resolved decisions — do not re-litigate:**

| Date | Decision | Reason / evidence |
|---|---|---|
| 2026-12-10 | Theme switch (Light, Dark, System; default System) in the sidebar and Settings, kept in this browser only, not in the wallet profile | Adesope asked for a switch; a display preference needs no account |
| 2026-12-10 | Token logos: the server passes CoinGecko `image_url` through as `imageUrl` only when it is `https` on `coin-images.coingecko.com` or `assets.coingecko.com` (else `null`, the client shows a letter monogram). The browser loads these public images directly from the CDN with `referrerpolicy="no-referrer"` and `alt=""` (the token name is already in the text). This is the only non-Earshot request the client makes; no key and no user data are sent | Logos make holdings and choices recognizable at a glance; INV-5 is about provider keys, which stay on the server. Credits in `docs/IMAGE_CREDITS.md` |
| 2026-12-10 | One decorative hero photo on Listen and Try it: a CC0 mixing-desk photo from Wikimedia Commons, stored in the repo as WebP, no AI editing | Adesope asked for real images; licensed for reuse; source and license in `docs/IMAGE_CREDITS.md` |
| 2026-12-10 | CoinGecko Pro key verified in the build container: `COINGECKO_API_TIER=pro`, `npm run check:providers` all pass, token OHLCV (BONK) HTTP 200 with 7 candles. With tier `pro` charts use the token's own OHLCV and fall back to the busiest established pool (`core/chartPool.js`) only if that call fails | Gate 0 item 1 now passes on the paid endpoint |
| 2026-12-09 | Product = Earshot, audio-first blind-first Solana wallet companion | Chosen after ideation; other ideas rejected for duplication |
| 2026-12-09 | Must build F1–F10; F11–F13 if time permits | Agreed scope; demo video need not show all features |
| 2026-12-09 | No AI/LLM anywhere in the money path; voice parsing is rule-based | Safety for blind users; key difference from Sola/Wally/Dexter |
| 2026-12-09 | Pitch leads with blind access + hearing the market; voice trading is supporting | Voice trading alone already exists on Solana |
| 2026-12-09 | No invented testimonials; state that blind-user testing hasn't happened yet | Honesty rules |
| 2026-12-09 | Agents never deploy; Adesope deploys | His standing rule |
| 2026-12-09 | Keyboard is the primary control; voice is required but never the only way | Voice input unsupported in Firefox and needs network |
| 2026-12-10 | Try-it mode: demo wallet (set by Adesope) + paste-any-address, both read-only; pasted addresses never stored | Judges won't connect funded wallets; visitors may want to hear their own wallet first |
| 2026-12-10 | Charts use **token OHLCV when the key allows it, else the token's top pool OHLCV** (`/pools/{pool}/ohlcv/{timeframe}?token={mint}`); the spoken summary names nothing different — both are CoinGecko onchain data | Gate 0: token OHLCV returns 401 on the demo key; pool OHLCV returns 200. The hackathon Pro key should enable token OHLCV |
| 2026-12-10 | Holdings use `getTokenAccountsByOwner` with `{ encoding: 'jsonParsed' }`, not `getParsedTokenAccountsByOwner` | The configured RPC (apiVersion 4.5.0-rc.1) returns `-32601 Method not found` for `getParsedTokenAccountsByOwner`; the standard method with `jsonParsed` returns the same parsed `tokenAmount` data |
| 2026-12-10 | `/v1/wallet/:address` still returns balances when CoinGecko fails, with `pricing: 'unavailable'` and every price `null`; the summary says "Prices are unavailable right now" | Fail closed on prices (INV-4) without hiding the user's balances; `provider_unavailable` stays for routes that are only price data |
| 2026-12-10 | `/v1/wallet/demo` resolves to `DEMO_WALLET_ADDRESS` on the server | The client needs the demo wallet without a new endpoint (§14 "no extra endpoints") |
| 2026-12-10 | Per-user rate limit (120/min per wallet or IP; sign-in challenge 10/min per IP) is in memory per server instance | Simple for launch; a shared store is the scale-up path (ROADMAP) |
| 2026-12-10 | Chart ranges: day = 24 × 1-hour candles, week = 42 × 4-hour candles, month = 30 × 1-day candles (CoinGecko onchain OHLCV) | Enough points for a ≤ 8 s melody; one request per chart |
| 2026-12-10 | Token search uses `/onchain/search/pools?include=base_token,quote_token`; a spoken symbol resolves to one token only if it is the single match, the only CoinGecko-listed match (`coingecko_coin_id` set), or has ≥ 100× the pool liquidity of the next match. Otherwise Earshot reads the options and asks (INV-9) | Real searches return many copycat tokens (e.g. "BONK" → 3 mints). Asking every time would make the feature unusable; the rule is deterministic and tested. Phase 5 re-checks this rule for the money path |
| 2026-12-10 | Alerts: each browser polls `/v1/prices` every 30 s for its own watchlist and detects threshold crossings locally (per-user threshold); the server's 30 s price cache is shared by mint, so CoinGecko sees one request per token set per 30 s however many users watch it | Keeps per-user state off the server (§12) and still batches provider calls across users. Browsers slow timers in background tabs (about once a minute), so alerts can arrive up to a minute late when the tab is hidden |
| 2026-12-10 | Watchlist holds up to 16 tokens, each with a distinct sound (4 waveforms × 4 pitches). Visitors (not signed in) keep their watchlist in the browser only | One distinct sound per token (FR-ALR-001); visitor data never reaches the server |
| 2026-12-10 | Market Radio market mode follows `/v1/market/movers` (CoinGecko trending pools, 1-hour change), built in Phase 3 instead of Phase 7; wallet mode follows 24-hour change of watched + priced held tokens | Radio needs market data; the endpoint is already in §14 |
| 2026-12-10 | Single-letter shortcuts also work while focus is on a radio button, checkbox or slider; only text fields swallow them | Otherwise R did nothing right after choosing a radio mode |
| 2026-12-10 | Swaps use Jupiter Swap v2 `GET /swap/v2/order` (with `taker` → base64 unsigned transaction + `requestId`) and `POST /swap/v2/execute` `{ signedTransaction, requestId }` → `{ status: "Success"\|"Failed", signature, code, totalOutputAmount, outputAmountResult }`. Read-back fields come from the order: `outAmount`, `otherAmountThreshold` (minimum), `slippageBps`, `priceImpactPct` (a fraction string, e.g. `"-0.00065"` = 0.065%), `feeBps`, `signatureFeeLamports + prioritizationFeeLamports + rentFeeLamports` (network fee). USD value of the amount in comes from CoinGecko | Live responses checked 2026-12-10. Without `taker`, `slippageBps` is 0 and fees are 0, so read-only quotes say "set when a wallet is connected" instead of a number |
| 2026-12-10 | Jupiter `/order` calls go through a server queue: 1 per second, and a caller who would wait more than 4 s gets `provider_busy`; HTTP 429 also maps to `provider_busy` | Free tier = 1 request/second shared by all users (FR-USR-002) |
| 2026-12-10 | INV-2's 30 s limit is checked on the client at the moment the transaction goes to the wallet. The server keeps each quote for 120 s so the user has time to approve in the wallet, accepts it once only, only from the wallet that asked for it, and only if the signed transaction matches the quoted one (exact bytes until 2026-12-12; now by meaning, see below) | The wallet pop-up itself takes time; the server window is a backstop, not the INV-2 clock |
| 2026-12-10 | Two confirmations must be separate presses: a confirm less than 600 ms after the previous attempt is ignored, and every attempt restarts that timer, so a held Enter key never counts twice. Enter confirms only when focus is not on a button, link or field (those keep their normal Enter); an empty "Say or type a command" box + Enter also confirms while a swap waits | Safety lab #2 must hold even with key repeat |
| 2026-12-10 | Earshot keeps 0.01 SOL for network fees: "all" and "half" of SOL use the balance minus 0.01, and the server refuses a SOL swap that would leave less (`insufficient_balance` with the real balance read out) | A swap that leaves no SOL for fees fails or strands the wallet |
| 2026-12-10 | Token choice for swaps is stricter than for listening: liquidity alone never decides (pool liquidity is easy to fake). A symbol resolves only if it is the single match or the only CoinGecko-listed match; otherwise `ambiguous_token` reads the options and the user says "choose 2". Tokens the user holds and SOL/USDC/USDT resolve to their known mints | Live search 2026-12-10: "PEPE" → 9 Solana mints, 2 CoinGecko-listed; unlisted ones show $2–4 M pool liquidity |
| 2026-12-10 | Safety lab #5 uses **PEPE** instead of TRUMP | Live search 2026-12-10: "TRUMP" now matches exactly one mint (`6p6x…iPN`), so it is no longer ambiguous; PEPE is |
| 2026-12-10 | "buy 10 dollars of X" spends USDC if the wallet holds enough, otherwise SOL converted at the CoinGecko price; the exact amount in is read back before any confirm | The read-back, not the conversion, is the safety step (INV-2) |
| 2026-12-10 | If the execute call fails or times out after signing, Earshot says "I could not confirm whether the swap landed. Check your wallet history before trying again." and never "Nothing was sent" | After signing, the transaction may have landed |
| 2026-12-10 | Limit orders use Jupiter Trigger **v2**: `POST /trigger/v2/auth/challenge` `{ walletPubkey, type: "message" }` → `{ challenge }`; wallet signs the text; `POST /auth/verify` `{ type, walletPubkey, signature (base58), authMode: "access_refresh" }` → `{ accessToken, refreshToken, expiresAt }` (15 min, refreshable); `GET /vault` (404 on first use → `GET /vault/register`); `POST /deposit/craft` `{ inputMint, outputMint, userAddress, amount, orderType: "price", orderSubType: "single" }` → `{ transaction, requestId, … }`; `POST /orders/price` `{ orderType: "single", depositRequestId, depositSignedTx, userPubkey, inputMint, inputAmount, outputMint, triggerMint, triggerCondition, triggerPriceUsd, expiresAt }` → `{ id, txSignature }`; `GET /orders/history`; cancel = `POST /orders/price/cancel/{id}` → `{ transaction, requestId }` then `POST /orders/price/confirm-cancel/{id}` `{ signedTransaction, cancelRequestId }` | Checked live 2026-12-10 with a throwaway unfunded key: challenge, verify, vault register, craft and history all answered as above. Craft right after a new vault can return 403 "No vault registered" once, so Earshot retries once after 1.5 s. Jupiter's own minimum error is `400 "Order must be at least 10 USD (current value: 5.90 USD)"` → `order_below_minimum` |
| 2026-12-10 | `/v1/me/orders/auth` is one route with two steps (no body → `{ authenticated }` or `{ authenticated: false, challenge }`; `{ signature }` → verify). `POST /v1/me/orders` drafts without `signedTransaction` and creates with it; `DELETE /v1/me/orders?id=` starts the cancel without a body and confirms it with `{ cancelRequestId, signedTransaction }` | Keeps to the PRD §14 endpoint list |
| 2026-12-10 | Jupiter order tokens are kept in server memory per signed-in wallet (never sent to the browser, never stored in the database). A restart means one more Jupiter login message | They act for the user on Jupiter; memory-only is the smallest safe choice. Moving funds still needs a wallet-signed transaction |
| 2026-12-10 | Earshot checks the $10 minimum itself first (CoinGecko price × amount) and refuses before any Jupiter call or login; with no price it fails closed. The trigger direction comes from the live CoinGecko price: a target above it means "rises to", below means "falls to", and the read-back says which | Safety lab #6 works without a Jupiter login; the user hears the direction instead of Earshot guessing from the verb |
| 2026-12-10 | Orders expire after 30 days (Jupiter needs `expiresAt`); "sell my X if…" sells all of X for USDC (USDC sells for SOL); "buy N dollars of X if…" spends USDC (or SOL) | Simple defaults that the read-back states |
| 2026-12-10 | Cancelling reads the order back and needs two confirmations **before** Earshot asks Jupiter to stop it, because Jupiter stops the order as soon as the cancel starts. If the user then rejects the withdrawal in the wallet, Earshot says the order is stopped and the tokens are still in the order vault | INV-2 applies to the withdrawal too; honest about the in-between state |
| 2026-12-10 | Fill announcements: while Earshot is open and the user has open orders, the browser checks `/v1/me/orders` every 60 s and announces any order that moved to `filled` | No background service in the MVP; the read-back tells the user it only announces while Earshot is open |
| 2026-12-10 | Visual rebrand (Adesope asked for a modern, wallet-like look): direction "a mixing desk at night" — graphite neutrals, one amber accent, Geist and Geist Mono (self-hosted, `@fontsource-variable/*` 5.3.1), keycaps for every shortcut, sidebar shell on laptop. Two content moments: the wallet readout (total + allocation meter) and the chart trace drawn from the same points you heard. Dark and light follow the system setting. Accessible names and behaviour unchanged | Chrome stays quiet so the content and focus ring read first; axe 0 violations in both themes at 390 and 1440 px |
| 2026-12-10 | F13 uses `GET /v1/market/new-pools` (CoinGecko `/onchain/networks/solana/new_pools?include=base_token,quote_token`, shared 60 s cache, first 20). The radar is off by default; turning it on says new pools are very risky and reads the newest 3; then every minute it reads only pools not heard before (3 at most, "and N more"). Name, pair, liquidity (`reserve_in_usd`) and age; no buy or trade control anywhere in the radar. Voice: "pool radar on/off", "any new pools" | Live shape checked 2026-12-10; new pools are mostly risky, so the radar informs and never invites a trade |
| 2026-12-10 | Chart pool choice: CoinGecko's first pool for SOL was a 1-day-old MONERO/SOL pool reporting $1.7B reserve, so a SOL "week" chart held only 24 h of candles. Live evidence (`/tokens/So111…112/pools?page=1`): pools created 2026-12-09, 12-05, 12-08, then SOL/USDC (created 2026-05-01, $82M 24 h volume). Now the chart uses the busiest pool (24 h volume) that is at least as old as the range; if none, the oldest pool. After the fix the SOL week chart has 42 candles from 3 Dec | A young or fake-liquidity pool must never define a token's history |
| 2026-12-10 | F12 answers only fixed questions: best/worst token today (CoinGecko 24 h change) or this week (live week chart of up to 8 biggest priced holdings), biggest holding, swaps today/yesterday. Any other question gets the list. Swaps come from Earshot's own record of swaps it executed (`swaps` collection, saved after a landed swap; if saving fails the swap still reports success with `historySaved: false`); Earshot says it only knows swaps made in Earshot. New route `GET /v1/me/swaps` | Reading all chain history is out of scope; honest about the source |
| 2026-12-10 | F11 runs fully in the browser: the melody is rendered by a pure synth (same voices and envelope as playback) into a 16-bit mono 22.05 kHz WAV, and a 1200×630 PNG cover card (name, range, price line, summary, "Data by CoinGecko API") is drawn on a canvas. Two separate buttons and voice phrases ("save the sound", "save the cover"); with a comparison, the first token is shared. No new endpoint | No server cost, works for any token with chart data; separate downloads avoid the browser's multiple-download prompt |
| 2026-12-10 | Deploy shape: the client on Vercel proxies `/api/*` to the API on Render (`vercel.json` rewrite), so the session cookie is first-party (Safari blocks third-party cookies). The API trusts `TRUST_PROXY_HOPS` proxies (default 1, Render + Vercel = 2) so per-user rate limits see the real client IP | A cross-site cookie would break sign-in on Safari; trusting all proxies would let anyone spoof their IP |
| 2026-12-10 | `VITE_SOLANA_RPC_URL` removed from env examples | Nothing used it; the client has no RPC calls |
| 2026-12-10 | After a chart plays, its spoken summary also stays on screen in the chart panel | Sighted and low-vision users can re-read it; screen readers also find it without waiting for the live region |
| 2026-12-10 | INV-7 and INV-8 now have explicit tests: every control on every screen has a name and no positive tabindex; no screen has a password/key/seed field; key material sent to any private route is never stored | §30 asks for a passing test per invariant |
| 2026-12-10 | Phase 7 uses `/v1/me/brief` (as in §14), not `/v1/brief/:wallet` (old §27 text) | A wallet in the URL would break INV-10 |
| 2026-12-10 | The brief is assembled in the browser from public live data (`/v1/wallet`, `/v1/prices`, `/v1/market/movers`), so visitors and Try it get it too. `/v1/me/brief` only holds the private part: `GET ?date=` → `{ streak, lastBrief }`, `POST { date }` records today once (the server reads the wallet total itself) | One builder for everyone; the server never trusts a client total |
| 2026-12-10 | Streak day = the user's local calendar date (`YYYY-MM-DD`); the server accepts only dates within one day of its own clock. Streak = consecutive days ending today, or yesterday if today isn't played yet | A morning habit follows the user's own day; the skew limit stops date games |
| 2026-12-10 | "Under 60 s" is enforced as at most 150 words (speech at about 150 words a minute): wallet total, change since the last brief, biggest wallet move (24 h), top 3 watchlist moves, top 3 trending movers by 24 h change, streak | Tested with worst-case long names |
| 2026-12-10 | Confidence check (INV-3) applies to money intents (swap, limit order, cancel order): below 0.75 Earshot repeats what it heard and asks again. Listening commands (charts, wallet, radio) run at any confidence because they move no money. A browser that reports confidence 0 (some Safari versions) therefore always re-asks money commands — fail closed | INV-3 is about money values; re-asking for "play SOL day" would only add friction |
| 2026-12-10 | Every screen with listening features has a "Say or type a command" box; the same deterministic parser handles typed and spoken text | Keyboard-only and Firefox users get the full grammar; the judge path says "say or type" |
| 2026-12-10 | "buy SOL if it drops to 120" has no amount, so the parser leaves the amount empty and Phase 6 asks for it; "sell my WIF if …" means all of it | INV-3: never fill in a money value |
| 2026-12-10 | ESLint pinned to 9.x (not 10) | `eslint-plugin-jsx-a11y@6.10.2` peer range stops at ESLint 9; a11y lint rules matter more than the newest ESLint |
| 2026-12-09 | Multi-user product: Sign in with Solana (signed message, no fee); private data per wallet; shared provider caches; Try-it is only a door, not the product | Adesope: "this is a multi user product" |

---
| 2026-12-12 | Rate limits key on the address the hosting proxies set, not on `X-Forwarded-For` hop counting. Evidence (live header check 2026-12-12): requests reach the API as browser → Vercel → Cloudflare → Render balancer → app. Hop count 2 picked a Cloudflare edge address that changes per request, so per-IP limits never fired (14/14 challenges passed). Cloudflare sets `cf-connecting-ip` (the caller: the browser, or Vercel's egress for site traffic); Vercel sets `x-vercel-forwarded-for` (the browser). The client key uses `x-vercel-forwarded-for`, else `cf-connecting-ip`, else `req.ip`. A second limit per `cf-connecting-ip` at 10× the normal limit stops a direct caller who fakes `x-vercel-forwarded-for` | A Vercel shared-secret header would need a secret in `vercel.json`; the two-key limit needs no secret |
| 2026-12-12 | The sign-in challenge is a standard Sign In With Solana message: `<site host> wants you to sign in…`, address, statement, then `URI`, `Version: 1`, `Chain ID: mainnet`, `Nonce`, `Issued At`, `Expiration Time`. Evidence: Phantom on the live site refused the old message ("Earshot wants you…" with a custom `Expires:` line) with "The app's signature request cannot be shown due to invalid formatting"; wallets parse any message with that first line as SIWS (`@solana/wallet-standard-util` grammar) and reject unknown fields. The host and URI come from `CLIENT_ORIGIN` | Wallets show a clear sign-in screen and check the site matches |
| 2026-12-12 | A fifth page, Docs (`/docs`), holds two onboarding guides: blind and screen reader users first, then sighted users. Voice examples on it come from one list that a test runs through the real parser, so the guide cannot drift from the grammar | Adesope asked for blind and sighted onboarding guides on a docs page |
| 2026-12-12 | Swaps: the last confirmation fetches a fresh quote before the wallet opens. Same tokens and amount, no new high-impact warning, and a minimum output at most 0.5% below the minimum read back → sign the fresh quote with a short "Fresh price checked" line; otherwise read the new quote in full and ask for two new confirmations. Confirmations stay open 120 s after the read-back. Evidence (live 2026-12-12): Jupiter `/swap/v2/order` for 0.02 SOL → USDC returned an RFQ quote (`router: jupiterz`, `guaranteedPrice: true`, `slippageBps: 0`, `otherAmountThreshold` = `outAmount`) with `expireAt` about 30 s after the request; in voice mode the read-back alone takes most of that, so the old 30 s confirm window re-quoted and re-read the trade again and again | Keeps INV-2 (heard deal, two confirms, quote < 30 s at the wallet) without a read-back loop |
| 2026-12-12 | A `guaranteedPrice` quote is read as "Fixed price from a market maker, so no slippage. You get at least …" instead of "Slippage up to 0 percent". `guaranteedPrice` added to the `/v1/swap/quote` response | 0 percent slippage sounded like a bug |
| 2026-12-12 | When the signed swap differs from the quote, the error names the part the wallet changed (accounts, recent blockhash or instructions). The check stays exact. Evidence: a live Phantom swap on 12 Dec failed with the old mismatch message; Phantom's docs say it may add Lighthouse assertion instructions to transactions it is given | Fail closed, but give the evidence needed to decide whether to allow a known wallet change |
| 2026-12-12 | Signed swaps and orders are checked by meaning, not by exact bytes. Earshot reads the quoted and signed transactions (legacy and v0, with lookup-table accounts resolved by table and index) and accepts the signed one only if: the signers and recent blockhash are the same, every quoted instruction (other than Compute Budget) is still there in order with the same program, accounts and data, and anything added is from Lighthouse (`L2TExMFKdjpN9kozasaurPirfHy9P8sbXoAN1qA3S95`) or the Compute Budget program. Anything else is refused, naming the program. Evidence: live Phantom (desktop Chrome, 12 Dec) changed the account list of a 0.01 SOL → USDC swap; Phantom's docs say it may add Lighthouse assertion instructions; Lighthouse's program id confirmed on docs.rs (lighthouse-sol) | Phantom users can swap; the swap's tokens, amounts, accounts and signers still cannot change |
| 2026-12-12 | Brave exposes `webkitSpeechRecognition` but blocks Google's speech service (every try ends in `network`). Earshot treats Brave (`navigator.brave`) as no voice input and says to use Chrome or Edge. Car mode in screen reader mode shows "Turn on spoken replies" | Live report: "Voice input needs a network connection" in Brave |
| 2026-12-14 | Stock read-backs: a healthy stock (no risks) is summed up as "NVIDIA by xStocks, fair price, enough liquidity. US market closed." with the gap, liquidity and pool share in the on-screen quote table; any risk reads every check in full after the warning, as before. 82 → 45 words for "buy $1 of NVIDIA" | Adesope asked for shorter stock trade replies (14 Dec); problems are still read out in full, so the safety checks are unchanged |
| 2026-12-14 | Swap expiry at Jupiter `/execute` now reports Jupiter's code and the seconds since the quote. Stock read-back lines merged (issuer and gap in one sentence; liquidity and pool share in one). Dollar values from 99.5 cents up are said as "$1.00", never "100 cents" | Evidence (live 14 Dec): two "buy $1 of NVIDIA" runs failed with "The quote expired before the swap landed" after the last-confirm refresh, so the read-back was not the clock. `GET /swap/v2/order` SOL→NVDAx returns `router: dflow`, `swapType: aggregator`, no `expireAt`, `lastValidBlockHeight` ~300 blocks ahead; Jupiter keeps the `requestId` at least 70 s (`/execute` with an unsigned tx at 70 s gives -1003, not -1). Docs: -1005 = expired before landing, "usually because it was signed too late"; -2003 = RFQ quote expired |
| 2026-12-14 | Swap read-backs shortened (bug fix during the feature freeze). The spoken read-back keeps amount in, its USD value, amount out, minimum received, slippage (or "fixed price"), price impact, Jupiter fee, every warning and how to confirm or cancel, in about half the words. The network fee moved from speech to the on-screen quote table. A fixed-price quote whose minimum equals its amount out says "for at least X, fixed price" once. RWA lines kept, with shorter wording | Evidence (14 Dec, live, voice mode): the RFQ read-back for 0.01 SOL to USDC was 63 words and took most of the ~30 s Jupiter RFQ life; now 31 words. INV-2 unchanged: FR-SWP-001 fields still read back in full |
| 2026-12-13 | Session cookie is `SameSite=Lax` (was `None` on https), `Secure` on https. Safe because the client reaches the API through the same-origin `/api` rewrite (2026-12-10 deploy shape) | Closes the open item from the 2026-12-11 review; a cross-site cookie is not needed and Lax blocks cross-site writes even without the Origin check |
| 2026-12-13 | Earshot repositioned at Adesope's request: from "audio-first Solana wallet companion" to "an audio-first trading app on Solana: hear and trade tokenized stocks, treasuries, gold and crypto by voice, with every deal read back before you sign." Tagline stays "Hear the market." A Markets screen (`/markets`) becomes the front door (a fifth main screen), and every Solana version of the listed assets (all issuers from `/rwas/{id}?tokens=true`) gets the same price-gap and liquidity check, not only the listed token | Adesope chose plan option A; the issuer check closes a gap where another issuer's thin token would trade without warnings |
| 2026-12-12 | F14 tokenized stocks and RWAs added at Adesope's request, as a panel (no new screen) with a curated list of 8 assets: NVIDIA, Tesla, Apple, Alphabet, S&P 500 (SPY), Nasdaq 100 (QQQ), gold, USDY. One Solana token per asset, the most liquid one. Evidence (live, Pro key, 12 Dec): `GET /rwas/list` → 1,913 assets (1,585 stocks, 316 ETFs, 12 commodities), no treasuries; `GET /rwas/markets?ids=…` → `tokenized_market_data.current_price` per asset in one call; `GET /rwas/{id}?tokens=true` → every tokenized version with `platforms.solana` and `issuer_details`. CoinGecko has no exchange (Nasdaq) price; `tokenized_market_data` is the aggregate of tokenized versions. Pyth Hermes equity prices returned HTTP 401 without a paid key. Treasuries come from the coin category `tokenized-treasuries` (`/simple/price?ids=ondo-us-dollar-yield`). Onchain `/simple/networks/solana/token_price/{mints}?include_total_reserve_in_usd=true&include_24hr_vol=true` gives price, liquidity and volume in one call. Same stock, different Solana tokens: NVDAx (xStocks) $4.0M liquidity, +0.2% vs reference; Ondo NVDA $1.6k liquidity, +3.9%; Securitize NVDA no price. VNX gold token is priced per gram (≈$120) while the gold reference is per ounce, so a free search would give a false 97% gap; curating avoids it. Jupiter `/swap/v2/order` routes USDC → NVDAx, SPYx and USDY | Curated list blocks lookalikes and unit mismatches; the reference is named honestly |

## 17. Real vs mocked

| Part | Real or mocked | How the UI shows it |
|---|---|---|
| Wallet holdings (Solana mainnet RPC) | Real | `REAL · SOLANA MAINNET` banner |
| Prices, charts, movers, new pools (CoinGecko) | Real | "Data by CoinGecko API" |
| Swaps (Jupiter v2) | Real, mainnet | Transaction signature announced |
| Limit orders (Jupiter Trigger v2) | Real, mainnet | Order ID announced |
| Stocks and real-world assets (F14) | Real (CoinGecko RWA + onchain, Jupiter) | "Data by CoinGecko API"; reference named "average tokenized price" |
| Try-it mode | Real data, read-only public wallet; no signing | `TRY IT · READ-ONLY` banner |
| Test fixtures | Used only inside automated tests | never shown in the app |

Fallback is only for infrastructure failure and is never silently swapped in. `REAL_VS_MOCKED.md` copies this table for judges.

---

## 18. Safety lab (live, for the demo)

Real requests through the real code, each blocked live:

| # | Attempt | Expected response |
|---|---|---|
| 1 | "Swap 10 SOL to USDC" while holding 1 SOL | `insufficient_balance` — "You only have 1 SOL. Nothing was sent." |
| 2 | Press Enter once after read-back | Still waiting — "Press Enter again to confirm." No wallet request |
| 3 | Wait over 2 minutes after read-back, then confirm | `quote_expired` — new quote read back |
| 4 | Say "swap fifteen SOL" with low speech confidence | `low_confidence` — asks to repeat |
| 5 | "Swap 1 SOL to PEPE" when several mints match | `ambiguous_token` — options read out; "choose 2" picks one |
| 6 | Limit order for $2 | `order_below_minimum` |
| 7 | Press Escape mid-flow | `user_cancelled` — "Cancelled. Nothing was sent." |
| 8 | Buy another issuer's version of a listed asset (e.g. Ondo's NVIDIA, about $2k liquidity, about 4% above average) | Warning read first, the safer listed version named; a third confirmation is required before the wallet opens |

---

## 19. Seeded scenario and success measures

Live market data changes, so the seeded checks use **fixtures in tests**:
- `fixtures/ohlcv-week.json` must always produce the exact note sequence and the summary "Up 12.4% this week. Highest on Friday. Lowest on Tuesday." (values derived from the fixture — agent creates the fixture and locks the expected output).
- `fixtures/parser-cases.json` — every phrase in §11.3 parses to the expected intent; every ambiguous/low-confidence case asks again.
- Trade state machine: every legal transition passes, every illegal transition throws.

| Measure | Target |
|---|---|
| Try-it mode → first chart melody | ≤ 60 s |
| Real swap end-to-end | Pass, signature announced |
| Safety lab | 7 / 7 blocked |
| Automated accessibility audit | 0 critical / serious |
| Fresh-clone setup | ≤ 5 min |

---

## 20. Test plan

- **Core tests (must exist and pass):** parser (all grammar + ambiguity + confidence), sonify (deterministic notes, high/low dings), trade state machine (INV-2), money math in base units (INV-1), summary/brief text builders, error envelope shape.
- **Server tests:** each route with provider calls stubbed in tests (supertest); input validation; caching; INV-5 (no key ever in a response).
- **Accessibility tests:** axe on every screen in jsdom/Playwright; keyboard-only navigation test for the main flow.
- **Announcer test:** in screen reader mode, speech synthesis is never called (INV-6).
- **Manual checks (Adesope):** real swap, real limit order, NVDA/VoiceOver pass, mobile browser pass.
- Test counts are reported only after they pass, and must match README and submission.

---

## 21. Product surfaces — 4 screens, no sprawl

1. **Home / Listen** — wallet summary, holdings list, chart player, watchlist + alerts, radio, brief. Banner + "Data by CoinGecko API".
2. **Trade** — swap and limit orders with the read-back panel and confirmation state.
3. **Car/gym mode** — one giant push-to-talk button.
4. **Settings + Help** — speech mode, voice speed, alert threshold, shortcut list.

Plus **Docs** (`/docs`) — two onboarding guides on one page: one for blind and screen reader users (shortcuts, speech modes, voice commands, sign-in, safe swaps) and one for sighted users. Static text, no data. Added 12 Dec 2026 at Adesope's request (§16).

Plus **Try it** (`/try`) — Home with the demo wallet preloaded, read-only, plus a field to paste any wallet address. Persistent banner: `REAL · SOLANA MAINNET` or `TRY IT · READ-ONLY`.

Plus **Markets** (`/markets`, F14, added 13 Dec) — the one place to find and trade tokenized stocks, funds, gold and treasuries: the asset list with price against the average tokenized price and liquidity, a Buy button per asset, the command box and the trade panel. Second in the menu. The same list also shows first on Try it.

---

## 22. Demo script — ≤ 3 minutes

| Time | Act | On screen | Line |
|---|---|---|---|
| 0:00–0:12 | Hook | Black screen, BONK melody, then NVIDIA spoken | "You just read a chart without seeing one." |
| 0:12–0:35 | The promise & betrayal | Facts with sources; stocks now on Solana | "Crypto said it was for everyone. For 43 million blind people, it never was. Now Wall Street is on Solana too — still behind a screen." |
| 0:35–1:20 | Trade the real world | Markets screen: T, "check NVIDIA", a real "buy 2 dollars of NVIDIA", uncut, Enter ×2, wallet, signature | "Hear it, check it's fair, buy it — by voice." |
| 1:20–1:45 | The wrong NVIDIA | Ondo's NVIDIA token: warning, third confirm, safer version named | "Same stock, different token. Earshot tells you before you pay." |
| 1:45–2:15 | Hear the market | Wallet, chart, compare | "Charts become melodies." |
| 2:15–2:35 | Safety lab | 2 blocks live | "It never guesses with your money." |
| 2:35–2:50 | The daily habit | Alert chime, brief snippet | "For those chained to charts: a way out." |
| 2:50–3:00 | Close | Title + CoinGecko + Solana | "Crypto said it was for everyone. We're making that true." |

Recording rule: record each act the moment it works. The real swap is shown uncut. Not every feature must appear.

---

## 23. Judge experience

- **First 10 s:** hear a chart without seeing one.
- **First 60 s:** open `/try` → press W → press C → hear BONK's week.
- **First 5 min:** watch video, try the safety lab in try-it mode (quote + read-back), read `REAL_VS_MOCKED.md`, open the code.

**60-second judge path (goes in README):**
1. Open `/markets` (or `/try`) — press **T** to hear tokenized stocks, gold and treasuries; type "check NVIDIA"; type "swap 0.5 USDC to NVIDIA" on Try it for a real read-only read-back with issuer, price gap and liquidity.
2. On `/try`, press **W** — hear the wallet.
3. Press **C**, pick a token, pick **week** — hear the chart.
4. Press **S**, say or type "swap 1 SOL to USDC" — hear the real quote read back (no signing in try-it mode).

---

## 24. Rubric → evidence (Consumer Apps track)

| Criterion | Evidence |
|---|---|
| Usefulness for a specific user ("use it next week?") | Anyone buying tokenized stocks, gold or treasuries: fair-price and liquidity check before each trade; blind users: full access; sighted users: brief, alerts, radio (§6) |
| CoinGecko data drives the product | §15 table; every spoken number and every melody comes from CoinGecko |
| Execution — works end to end, runnable from README | Real swap signature, tests, quickstart |
| Meaningful Solana integration | Wallet reads, Jupiter swaps and limit orders on mainnet |
| Clear design and 3-minute demo story | §2, §22, accessibility audit results |

---

## 25. Positioning and judge Q&A

**Positioning statement:**
> Stocks, gold and treasuries now trade on Solana, but only for people who can read charts and trust pop-ups. Earshot is the audio-first way to find and trade them — and crypto — with a spoken fair-price and liquidity check and a read-back before every trade. Built for people who can't see the screen, useful for everyone.

**Prepared answers:**
- *How is this different from Sola AI / Wally / Dexter?* They are AI assistants for commands. Earshot is blind-first, turns charts and price moves into sound, and uses no AI in the money path.
- *What's real?* Everything in §17 — mainnet wallet reads, swaps, limit orders, live CoinGecko data.
- *What stops a wrong trade?* Read-back + two confirmations + 30 s quote expiry + no guessing (§18).
- *Did you test with blind users?* Not yet — designed from published research; that is the next step.
- *Why CoinGecko?* Its RWA data is the reference for every stock, fund and gold token, and its onchain data gives each Solana token's price, liquidity and pools. Plus long-tail coverage — any Solana token can be heard.
- *Why not the Nasdaq price?* CoinGecko gives the average price of all tokenized versions, not the exchange price, so Earshot says "average tokenized price" and never "stock price". A paid exchange feed is on the roadmap.
- *What didn't you finish?* Honest list + ROADMAP.

**Innovation note:** we combine known techniques (sonification, screen-reader-first design, deterministic voice parsing, Jupiter trading). The originality is joining them into one blind-first, audio-first trading app for tokenized real-world assets and crypto on Solana.

---

## 26. Scope control

**P0 — must ship:** F1 Hear wallet · F2 Accessibility modes + keyboard · F3 Hear a chart · F4 Sound alerts · F5 Voice commands · F6 Safe swap · F7 Morning Earful · F8 Market Radio · F9 Car/gym mode · F10 Voice limit orders · Try-it mode.
**P1 — only after P0 works and the demo is recorded:** F11 Share the sound · F12 Ask your wallet · F13 New pool radar.
**Never in this build (→ ROADMAP.md):** AI/LLM features, native apps, other languages, other chains, custody, braille-display-specific support.

---

## 27. Build order and phases

The agent builds continuously: when a phase passes its acceptance criteria and `npm run verify`, it updates `PROJECT_STATE.md`, commits, pushes, and starts the next phase. It stops only for manual tasks it cannot do (see CLAUDE.md §10).

### Phase 0 — Foundation + Gate 0
- **Goal:** working monorepo, accessible app shell, provider checks.
- **Scope:** npm workspaces; Vite React client; Express server with `/health`; ESLint + Prettier + Vitest; `npm run verify`; `.env.example` files; error envelope; announcer (live region + synthesis, INV-6) with tests; keyboard shortcut system + help; banner; "Data by CoinGecko API" footer; `npm run check:providers` script that calls each provider once and prints pass/fail per Gate 0 item (no secrets printed).
- **Acceptance:** verify passes; shell is keyboard-navigable with skip link and visible focus; axe clean; check script reports Gate 0 items 1–2 (or reports keys missing).
- **Tests:** announcer, shortcut map, error envelope, health route.
- **Record:** —

### Phase 1 — Users + F1 Hear your wallet + F2 modes + Try-it mode
- **Scope:** MongoDB connection; Try-it mode with demo wallet + paste-any-address (FR-TRY-001/002); Sign in with Solana (`/v1/auth/*`), sessions, `/v1/me/profile`; per-user rate limit; `/v1/wallet/:address` (public read), Solana + CoinGecko providers with shared caching, holdings list, spoken summary builder, wallet adapter connect, speech mode setting saved per user (browser-only for visitors), `/try`.
- **Acceptance:** two different wallets sign in and each sees only their own settings; replayed or expired challenge → `challenge_expired`; real wallet summary announced from mainnet data; unpriced tokens announced honestly; both speech modes work; axe clean.
- **Tests:** challenge/verify (valid, expired, replayed, wrong signer), INV-10 (user A cannot read/write user B), summary builder, address validation, provider stubs, INV-4, INV-6.
- **Review:** Checkpoint A.

### Phase 2 — F3 Hear a chart
- **Scope:** `/v1/chart/:mint`, token search, sonify core, Web Audio player, spoken chart summary, compare two tokens.
- **Acceptance:** melody plays for a long-tail token; dings at high/low; summary matches fixture expectations.
- **Tests:** sonify fixture → exact notes; summary text.
- **Record:** Act "Hear the market".

### Phase 3 — F4 Sound alerts + F8 Market Radio
- **Scope:** per-user watchlists (`/v1/me/watchlist`), sound identity assignment, shared batched price polling (30 s, one fetch per token set across all users) with per-user threshold detection, alert sounds, Market Radio (portfolio/market modes).
- **Acceptance:** alert fires on a simulated threshold crossing in tests and on real moves in the app; radio responds to live price changes; storage failure → `storage_unavailable` while listening still works.
- **Tests:** threshold detector, sound identity uniqueness, watchlist routes.

### Phase 4 — F5 Voice commands + F9 Car/gym mode
- **Scope:** deterministic parser (§11.3), recognizer wrapper with confidence handling, command router to every feature, car mode screen.
- **Acceptance:** every grammar phrase routes correctly; low confidence re-asks; Firefox shows "voice input not supported, use keys"; car mode reachable by voice and key.
- **Tests:** `fixtures/parser-cases.json` fully passing.

### Phase 5 — F6 Safe swap
- **Scope:** trade state machine, `/v1/swap/quote` + `/v1/swap/execute`, read-back builder, double confirm, 30 s expiry, high-impact third confirm, result announcement.
- **Acceptance:** state machine tests pass; safety lab items 1–5 and 7 blocked; real swap verified by Adesope (manual task, non-blocking).
- **Tests:** INV-1, INV-2, state machine, read-back text.
- **Review:** Checkpoint B.
- **Record:** Act "Safe swap" (by Adesope).

### Phase 6 — F10 Voice limit orders
- **Scope:** Trigger v2 auth (challenge signed in wallet), create/list/cancel, order records, fill polling + announcement.
- **Acceptance:** order created and cancelled for real (manual task, non-blocking); `order_below_minimum` enforced; same read-back + double confirm.

### Phase 7 — F7 Morning Earful
- **Scope:** `/v1/market/movers`, `/v1/me/brief` (session wallet, INV-10; see §16), brief text builder (≤ 60 s), streak.
- **Acceptance:** brief plays with real data; streak increments once per day.
- **Tests:** brief builder length/content, streak logic.

### Phase 8 — Polish, audit, docs
- **Scope:** full axe audit, 390px check, keyboard-only walkthrough, README (judge path, sponsor table, real vs mocked, limits), REAL_VS_MOCKED.md, deploy config files (no deploying).
- **Acceptance:** §30 items the agent can verify are checked; manual task list for Adesope is final.
- **Review:** Checkpoint C.

### Phase 9 — P1 extras (only if all above are done): F11, F12, F13 in that order.

### Phase 11 — Trading tokenized assets as the core (added 13 Dec)
- **Scope:** new positioning everywhere; Markets screen with Buy buttons; every Solana version of the listed assets checked against the reference, with the safer listed version named; stocks line in the brief; demo script §22.
- **Acceptance:** copy matches §1 in PRD, README, app meta and docs; `/markets` axe clean; buying Ondo's NVIDIA (live) warns and needs a third confirm; tests for the issuer check.

### Phase 10 — F14 Stocks and real-world assets (added 12 Dec)
- **Scope:** curated asset list, `/v1/rwa` + `/v1/rwa/:mint`, reference gap and liquidity rules (pure core), US market hours note, panel + key T + voice, curated names in token search, read-back lines and third confirm in the swap flow, wallet names stock and treasury tokens, docs.
- **Acceptance:** FR-RWA-001/002; safety lab #8 blocked in tests; live list on `/try`; axe clean.
- **Tests:** gap and risk rules, market hours, routes with stubbed providers (null price, null liquidity, provider down), parser phrases, read-back text, state machine third confirm.

---

## 28. Deadline plan (WAT)

| Day | Target phases | End-of-day gate |
|---|---|---|
| Wed 10 Dec | 0, 1 | Real wallet summary spoken |
| Thu 11 Dec | 2, 3 | Chart melody + alerts work |
| Fri 12 Dec | 4, 5 | Voice commands + safe swap work |
| Sat 13 Dec | 6, 7 | Limit orders + brief work |
| Sun 14 Dec | 8 (+9 if time) | Docs complete; Adesope deploys + records |
| Mon 15 Dec | Fixes only; submit before 18:00 WAT | Submitted |

- **After the internal cutoff:** fixes only (links, video, README, secrets).
- **After the deadline:** demo stays live; no feature commits.

---

## 29. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Wallet pop-up not screen-reader friendly | High | Read-back + double confirm happen before it; manual test; honest note |
| Voice input unsupported (Firefox) / needs network | Medium | Keyboard is primary; clear message |
| Two voices at once with screen readers | High | INV-6, screen reader mode default when detected preference unknown → ask on first run |
| CoinGecko rate limits | Medium | Server cache; poll only watched tokens |
| Analyst key expires 31 Dec | Low | Judging ends 22 Dec; demo-key fallback labelled |
| Real-money mistakes in testing | High | Tiny amounts; Adesope runs real trades |
| Scope (10 features in ~6 days) | High | Small first versions; P1 only after P0 |
| Voice trading seen as "already exists" | Medium | Lead with hearing + blind-first; §25 |
| Many users hit Jupiter's 1 request/second free limit | High at scale | Server queue + `provider_busy`; paid tier is the scale-up path |
| One user reads or changes another user's data | Critical | INV-10; wallet always from session; tests for cross-user access |

---

## 30. Definition of finished

- [x] A stranger can open `/try` and hear a wallet and a chart.
- [ ] A real swap works end-to-end on mainnet with signature announced.
- [ ] A real limit order is created and cancelled.
- [ ] Safety lab 7/7 blocked live.
- [x] Every invariant in §11 has a passing test.
- [x] Two users signed in at the same time each see only their own data.
- [x] Automated accessibility audit: 0 critical/serious on all screens.
- [x] Clean clone → install → verify passes; quickstart works as written.
- [ ] Video ≤ 3 min; real swap uncut.
- [ ] §17, REAL_VS_MOCKED.md, banners, README and submission agree.
- [x] PROJECT_STATE.md is current.

---

## 31. Submission fields and deliverables

| Field | Answer / source |
|---|---|
| Live app / demo link | https://earshot-sol.vercel.app (Try it: https://earshot-sol.vercel.app/try) |
| Public GitHub repo | https://github.com/london160771/earshot |
| Demo video (≤ 3 min, public link) | [ ] |
| README: setup, `.env.example`, "How CoinGecko API is used", "How Solana is used", 2–4 screenshots/GIFs | README |
| CoinGecko attribution wherever data is shown | UI footer |
| Track | Consumer Apps |

---

## 32. Future story

- **Roadmap:** test with blind users (r/Blind, AppleVis); native mobile with background audio; more languages and voices.
- **Why others will need this:** every wallet will face accessibility rules and users who want hands-free crypto; Earshot's sonify core and safe-trade flow can become a library other wallets embed.

---

## 33. Open questions

| # | Question | Owner | Decide by |
|---|---|---|---|
| 1 | Founder's personal reason for the story (true only) | Adesope | Before recording |
| 2 | Which public wallet address to use for `/try` | Adesope | **Answered 2026-12-10:** Adesope set `DEMO_WALLET_ADDRESS` in the cloud env |
| 3 | Gate 0 item 3 result (wallet pop-up with screen reader) | Adesope | Phase 5 |
