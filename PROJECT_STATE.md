# PROJECT_STATE — Earshot

> Where the project actually stands right now. A progress log, not requirements (those live in `PRD.md`).
> Update at the end of every phase, before committing. Only write what was verified.
> If this file and the repo disagree, the repo wins. Fix this file.

**Last updated:** 2026-12-12 · **By:** Claude (Docs page) · **Commit:** see build log

---

## 1. Right now

- **Active phase:** none — all phases built (PRD §27)
- **Status:** P0 and P1 (F11–F13) built and verified. Real-money runs, deploy and video are left (§11).
- **Next step:** Adesope's manual tasks (§11)
- **Blocked by:** nothing. `SESSION_SECRET` and `CLIENT_ORIGIN` are not set in the cloud env (§11 task 9); tests and local dev use generated values.

## 2. Phase tracker

| Phase (PRD §27) | Status | Verified on | Commit | Review checkpoint |
|---|---|---|---|---|
| 0 — Foundation + Gate 0 | Done | 2026-12-10 | ffa7aa1 | — |
| 1 — Users (Sign in with Solana) + F1 Hear wallet + F2 modes + Try-it | Done | 2026-12-10 | 7de7fa9 | A done |
| 2 — F3 Hear a chart | Done | 2026-12-10 | f4b135a | — |
| 3 — F4 Sound alerts + F8 Market Radio | Done | 2026-12-10 | 206d3af | — |
| 4 — F5 Voice commands + F9 Car/gym mode | Done | 2026-12-10 | 0345991 | — |
| 5 — F6 Safe swap | Done (real swap = manual task #4) | 2026-12-10 | dba1579 | B done |
| 6 — F10 Voice limit orders | Done (real order = manual task #5) | 2026-12-10 | ce4f10c | — |
| 7 — F7 Morning Earful | Done | 2026-12-10 | 9c1049a | — |
| 8 — Polish, audit, docs | Done | 2026-12-10 | see build log | C done |
| 9 — P1: F11, F12, F13 | Done | 2026-12-10 | see build log | — |

## 3. Last verification

| Check | Command | Result | Date |
|---|---|---|---|
| Full gate | `npm run verify` | Pass (exit 0) | 2026-12-10 |
| Tests | `npm test` | 458 passed (server 177, client 281) | 2026-12-10 |
| Clean clone | fresh `git clone` + `npm ci` + `npm run verify`, no `.env` | Pass (exit 0, 412 passed) | 2026-12-10 |
| Lint | `npm run lint` | 0 errors, 0 warnings; Prettier clean | 2026-12-10 |
| Build | `npm run build` | Pass | 2026-12-10 |
| Accessibility (axe) | in `npm test` + Chromium axe at 390px | 0 critical/serious in jsdom on every screen; Chromium: 0 violations on `/`, `/trade`, `/car`, `/settings`, `/try` and the 404 page, light and dark, at 390px | 2026-12-10 |
| Keyboard | Playwright Tab walk on `/try` | 80 Tab presses: 25 distinct stops, wraps (no trap), every stop shows a focus ring | 2026-12-10 |
| UI at 390px | Playwright screenshot | No horizontal overflow; skip link visible on focus | 2026-12-10 |
| Fixture checks (PRD §19) | `npm test` | `ohlcv-week.json` → exact locked notes + "Up 12.4% this week. Highest on Friday. Lowest on Tuesday."; `parser-cases.json` → 55 cases all pass; trade state machine and read-back text tests pass (`client/test/trade.test.js`) | 2026-12-10 |
| Providers (Gate 0) | `npm run check:providers` | All pass on the Pro tier, including token OHLCV (PRD §16) | 2026-12-10 |

## 4. What works (verified)

- Monorepo (`client/`, `server/`, npm workspaces); `npm run verify` gate.
- Express 5 API with `GET /health` (`{ ok, providers }`, never returns secrets), CORS locked to `CLIENT_ORIGIN`, structured error envelope for all PRD §11.2 codes, fail-closed error handler.
- React 19 app shell: skip link, banner (`REAL · SOLANA MAINNET` / `TRY IT · READ-ONLY` on `/try`), main menu for the 4 screens + `/try`, focus moves to the new heading on navigation, "Data by CoinGecko API" footer on every screen.
- Announcer: screen reader mode writes only to ARIA live regions (INV-6); built-in voice mode queues speech without overlap; Escape stops speech.
- Keyboard shortcuts from PRD §11.3 + `?` help panel (spoken list); every shortcut works.
- Speech mode switch saved in the browser.
- `npm run check:providers` (Gate 0).
- **F13 (New pool radar):** off by default; when on, warns about risk and reads new Solana pools (name, pair, liquidity, age) every minute, only ones not heard before. No buy button.
- **F12 (Ask your wallet):** "what's my best/worst token today / this week", "what's my biggest holding", "what did I swap today / yesterday" (signed in; swaps made through Earshot). Other questions get the list.
- **F11 (Share the sound):** after any chart plays, save its melody as a WAV and a cover card PNG (name, range, price line, summary, "Data by CoinGecko API"), by button or voice.
- **Phase 7 (Morning Earful):** B, "morning brief" or the Play button. Under 60 s (≤ 150 words): wallet worth, change since your last brief, biggest wallet move, top 3 watchlist moves, top 3 Solana movers (CoinGecko trending), streak. Signed-in users get a daily streak (`/v1/me/brief`, once per day, per wallet); Try it and visitors get the brief without a streak. Verified live in Chromium on `/try`: "Your wallet is worth 39 cents. Biggest move: SOL, down 4.6 percent today. Top Solana movers today: QEPE up 1029 percent, …"; axe 0 violations, no overflow at 390px.
- **Phase 6 (limit orders):** "sell my WIF if it hits 3 dollars", "buy 20 dollars of SOL if it drops to 120", "read my orders", "cancel order 1" (O and L keys too). One-time Jupiter login (a signed message, no fee) when first needed. Read-back states amount, value, direction (from the live price), current price and 30-day lifetime; two confirmations; the wallet signs the deposit; the order ID's transaction is linked. Cancel: read-back + two confirms, then the withdrawal is signed. Orders under $10 are refused before any login or signing (safety lab #6). Fills are announced while Earshot is open. Order records saved per wallet in MongoDB (`orders`). Verified live against Jupiter with a throwaway unfunded key through Earshot's own API: login, vault, history and the balance check.
- **Phase 5 (safe swap):** `/v1/swap/quote` and `/v1/swap/execute` (Jupiter Swap v2). Trade state machine (PRD §11.1, illegal transitions throw, every transition logged). Read-back says amount in, its USD value (CoinGecko), estimated amount out, minimum, slippage, price impact, Jupiter fee and network fee. Two separate confirmations (Enter, the Confirm button, or "confirm"); a third over 5% price impact; quote older than 30 s → new quote read back; Escape/"cancel" stops before signing. Amounts in BigInt base units end to end. Signing via Wallet Standard `solana:signTransaction`; result announced with amount received and a short signature (full one + Solscan link on screen). Try it gives a real read-only quote and read-back, then says signing needs a wallet. Safety lab 1, 2, 3, 4, 5 (PEPE) and 7 are blocked in automated tests; 1, 2, 5, 7 also checked live in Chromium on `/try` with real data. Checkpoint B review done (see build log).
- **Phase 4:** deterministic parser for every PRD §11.3 phrase (spoken numbers, "half", "all", "$5", mint addresses kept exact); asks for missing values; re-asks money commands under 0.75 confidence ("I heard 15 SOL. I'm not sure. Please say the amount again."). Speech recognition wrapper (Chrome/Edge/Safari) with plain error messages; Firefox shows "Voice input is not supported in this browser. Use the keys or type a command." "Say or type a command" box on Listen and Try it. Command router to every built feature (swap, orders, brief say "not built yet" until their phases). Voice speed (slower/faster) in built-in voice mode. Car and gym mode: one giant "Tap and speak" button; M or "car mode" / "exit car mode". Verified live in Chromium: 6 typed commands against real data; axe 0 violations on /car.
- **Phase 3:** `/v1/me/watchlist` (per user, distinct sound per token, max 16; INV-10 tested in memory and on real MongoDB), `/v1/prices` (shared 30 s cache), `/v1/market/movers` (trending pools). Client: watchlist panel (A key; visitors keep it in the browser), "hear its sound" preview, sound alerts (rising chime / low thud + text announcement; threshold from settings, default 3% in 15 min), Market Radio (R key; wallet or market mode; calm when flat, busier when moving; volume). Verified live in Chromium: watched Bonk, alerts on, radio on market and wallet modes with real data; axe 0 violations at 390px.
- **Phase 2:** `/v1/chart/:mint?range=day|week|month` and `/v1/tokens/search?q=` (symbol or mint; asks when several real tokens share a name). Pure sonify core (log price → pentatonic pitch, high/low dings, ≤ 8 s, deterministic) and chart summary builder. Web Audio player. Chart panel on Listen and Try it: C focuses it; type a token or pick one from your wallet; choose day/week/month; optional compare. Verified live in Chromium: KIMCHI (long-tail), Bonk and JUP charts played and were summarised from real CoinGecko data; axe 0 violations at 390px.
- **Phase 1:** Sign in with Solana (`/v1/auth/challenge|verify|signout`): single-use 5-minute challenges, ed25519 signature check, HTTP-only session cookie (hashed in DB, 7 days). `/v1/me/profile` GET/PUT keyed by the session wallet only (INV-10). Per-user rate limit.
- `/v1/wallet/:address` (and `/v1/wallet/demo`): SOL + Token + Token-2022 holdings from mainnet RPC, priced by CoinGecko with a shared cache. Verified live: the demo wallet read in ~0.2–0.8 s; an unpriced token (KIMCHI) announced as "price unavailable".
- Client: spoken wallet summary (count, total, largest, biggest move, unpriced, price age, "Prices from CoinGecko" once per session); holdings table; W hears the wallet; K signs in via Wallet Standard wallets; `/try` with demo wallet + paste any address (validated, never stored); speech mode saved per signed-in user.

## 5. Real vs mocked right now

See `REAL_VS_MOCKED.md`. Everything uses live data; no mocks in the app. Not yet proven with real money: swap (task #4) and limit order (task #5).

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
| Hear the market | yes (wallet + chart + compare on `/try`) | no | |
| Safe swap (real) | after manual task #4 passes | no | |
| Safety lab | yes: items 1, 2, 3, 4, 5, 7 on `/try`; item 6 on `/trade` signed in ("buy 2 dollars of SOL if it drops to 120") | no | |
| Daily habit | yes (alert chime, radio, Morning Earful on `/try`; streak needs sign-in) | no | |

## 8. Known issues and limitations

- CoinGecko token OHLCV needs the paid plan; charts will use top-pool OHLCV on the demo key (PRD §16).
- MongoDB Atlas is not reachable from the cloud build sandbox (only HTTPS leaves it), so storage was tested against a real MongoDB engine (`mongodb-memory-server`), not Atlas. Without the database, sign-in reports `storage_unavailable` and listening still works.
- The demo wallet currently holds 2 tokens worth about $0.39 (SOL + KIMCHI). It works, but a wallet with more tokens would demo better (manual task #12).
- Built-in voice mode was tested with a fake speech engine; hearing it in a real browser is part of manual task #6.
- Rate limits are per server instance (PRD §16).
- The demo wallet holds less than 0.01 SOL, so a SOL swap from it says "You only have … SOL" (Earshot keeps 0.01 SOL for fees). A pasted wallet with more SOL or USDC gives a full read-only read-back. Manual task #12 would fix this for the demo.
- In a week chart, "Highest on Thursday" can be ambiguous when the 7-day window holds two Thursdays.
- Limit-order fills are announced only while Earshot is open (checked every 60 s).
- Jupiter order logins live in server memory; after a server restart the user signs the Jupiter login message again.
- Alerts depend on the tab staying open; hidden tabs poll about once a minute (browser throttling).
- Android phone-wallet (Mobile Wallet Adapter) signing is untested on a real phone. A swap or order signs right after one server call; if Chrome blocks the switch to the wallet because the tap was too long ago, the trade fails closed with "Your wallet rejected the request". Signing inside a wallet's own browser avoids this.

## 9. Handoff notes

- **Read first:** `CLAUDE.md`, PRD §27 for the active phase, then this file.
- **Branch:** `main` · **Uncommitted work:** none
- **Env vars needed (names only):** server: `COINGECKO_API_KEY`, `COINGECKO_API_TIER`, `SOLANA_RPC_URL`, `JUPITER_API_KEY`, `MONGODB_URI`, `SESSION_SECRET`, `CLIENT_ORIGIN`, `DEMO_WALLET_ADDRESS`, `PORT`, `TRUST_PROXY_HOPS`; client: `VITE_API_URL`
- **Deploy files:** `vercel.json` (client + `/api` proxy), `render.yaml` (API). Guide: §11 task 7.
- **Watch out for:** CLAUDE.md §8 gotchas.

## 10. Build log

Newest first.

- **2026-12-12 — Phantom swaps.** Phantom changed the accounts of a live swap, so the exact-bytes check refused it. New `server/src/core/{messageParser,walletChanges,walletChangeText}.js`: swaps and orders accept wallet-added Lighthouse and Compute Budget steps only; signers, blockhash and every quoted step (program, accounts, data) must be unchanged. Tests: `server/test/walletChanges.test.js`. Open: whether Jupiter `/execute` accepts a Phantom-changed RFQ transaction needs one live try.
- **2026-12-12 — Installable app and phone wallets.** Earshot is now an installable PWA: fuller `site.webmanifest` (id, scope, maskable icons made from the brand mark, Try it and Car mode shortcuts), `client/public/sw.js` (caches the app shell and hashed assets, never caches `/api` or `/v1`, so prices still fail closed offline), registered only in production builds (`client/src/pwa/registerServiceWorker.js`), plus `vercel.json` headers for `sw.js` and the manifest. Connect wallet on phones: Android Chrome registers Solana Mobile Wallet Adapter (`@solana-mobile/wallet-standard-mobile` 0.7.2, loaded lazily on Android only) as a wallet-standard wallet, so Sign in opens Phantom, Solflare or any installed MWA wallet; because Android needs a fresh tap to switch apps again, sign-in shows a "Sign the message" button after connecting. On iPhone (or any phone browser with no wallet) Sign in shows "Open in Phantom / Solflare / Backpack" universal links (formats from each wallet's browse-deeplink docs) that reopen the same page inside the wallet's browser, where the normal sign-in works. Files: `client/src/wallet/{mobilePlatform,registerMobileWallet}.js`, `hooks/useSession.js`, `components/AccountControls.jsx`, `styles.css`, `index.html`, test `client/test/mobileWallet.test.jsx`. Tests after merging main and adding phone steps to the /docs guides and README: 529 passed (server 190, client 339); `npm run verify` exit 0; Chromium preview: service worker active, zero installability errors, Pixel 7 emulation reaches the phone-wallet bridge, iPhone 13 emulation shows the three links (390px screenshot checked). Manual task added: #13. Limitation: not yet tried on a real phone.
- **2026-12-12 — Docs page and README.** New `/docs` page in the main menu with two onboarding guides: blind and screen reader users (first minute, screen reader mode vs built-in voice mode, every shortcut, every voice command, sign-in, safe swaps) and sighted users. Files: `screens/DocsScreen.jsx`, `components/docs/*`, `core/voiceExamples.js`, `routing/routes.js`, `NavIcon.jsx`, styles. Every voice example on the page is run through the real parser in `test/docs.test.jsx`; the shell test covers `/docs` with axe. README updated to the live app (Guides link, Getting started, speech mode note in the judge path, live deploy). PRD §21 and §16 updated. Tests after merging main: 522 passed (server 190, client 332); verify exit 0. Checked in Chromium at 390px and 1280px.
- **2026-12-12 — Trade voice, fresh quotes, car mode.** From live testing: (1) the trade read-back repeated because confirms after 30 s re-quoted and re-read it; swaps now allow 120 s to confirm and fetch a fresh quote on the last confirm (`core/trade/refresh.js`, `REFRESHED` / `PRICE_MOVED` in the state machine), signing it if no more than 0.5% worse, else reading the new deal once. (2) Earshot stops speaking when you press Speak a command, Run command or Enter. (3) RFQ quotes read "Fixed price from a market maker, so no slippage". (4) A wallet-changed transaction names what changed. (5) Brave is treated as no voice input with a Chrome/Edge message; car mode offers "Turn on spoken replies". PRD §11, §16 (4 entries), §18 lab 3. Tests: server 190, client 298; verify exit 0.
- **2026-12-12 — Wallet sign-in message fixed.** Phantom refused to show the sign-in request ("invalid formatting"): the message began like Sign In With Solana but used the name `Earshot` as the domain and a non-standard `Expires:` line. `server/src/auth/challenge.js` now builds a standard SIWS message with the site host from `CLIENT_ORIGIN`. Tests: 480 passed (server 189, client 291); verify exit 0. New: `server/test/signInMessage.test.js` (checked against the wallet-standard SIWS grammar).
- **2026-12-12 — Voice command feedback.** Reported live: "Speak a command" seemed to do nothing. Reproduced on the live site with a scripted recogniser: the command ran, but in the default screen reader mode the reply goes only to ARIA live regions and the "Last said" line at the bottom of the page, so a sighted user without a screen reader saw and heard nothing. New `components/VoiceFeedback.jsx` under the command bar and in car mode shows "Listening. Speak now.", "You said: …", the reply, and a hint to turn on built-in voice mode. `speech/recognizer.js` now stops after 12 s if the browser never answers (button no longer sticks on Listening) and reports a failed `start()`. Tests: 478 passed (server 187, client 291); verify exit 0. Real microphone still untested in the cloud (manual task #6).
- **2026-12-12 — Anonymous rate limits fixed.** A temporary header check on the live API showed the chain browser → Vercel → Cloudflare → Render → app; the hop-count IP was a changing Cloudflare edge address. New `server/src/middleware/clientAddress.js`; `rateLimit.js` keys anonymous callers on `x-vercel-forwarded-for` / `cf-connecting-ip`, plus a 10× per-edge cap that stops faked forwarded addresses. Check removed. PRD §16: 1 entry. Tests: 476 passed (server 187, client 289); verify exit 0. New: `server/test/rateLimit.test.js`.
- **2026-12-11 — General + security review.** Repo and live site reviewed (auth, sessions, CORS, cross-site writes, swap/order money path, secrets in bundle, npm audit 0). Added `server/src/middleware/securityHeaders.js` (nosniff, no-referrer, `no-store` on `/v1/me` and `/v1/auth`) and security headers in `vercel.json` (no framing, nosniff, referrer policy, microphone only for this site). Found live: per-IP rate limits do not hold in production (requests via Vercel and spoofed `X-Forwarded-For` both pass 14/14 challenges in a minute); see §8. Tests: 470 passed (server 181, client 289); verify exit 0.
- **2026-12-10 — Light / dark switch.** `core/theme.js` (system, light, dark), `theme/{themeStore,useTheme}.js` (saved in this browser, follows the system when set to System), `components/ThemeSwitch.jsx` in the sidebar (icons) and Settings (labels). CSS light theme now keys on `html[data-theme]`; a small inline script in `index.html` sets it before first paint. Tests: `client/test/theme.test.jsx`.
- **2026-12-10 — Logo and favicon.** New mark: a sound wave that turns into a rising price line, amber on a graphite tile. `components/LogoMark.jsx` in the sidebar brand (the trace redraws while sound is live; off under reduced motion). `client/public/{favicon.ico,favicon.svg,apple-touch-icon.png,icon-192.png,icon-512.png,site.webmanifest}` linked in `index.html`. Logo files in `docs/brand/` (SVG + PNG, dark and light), shown at the top of the README.
- **2026-12-10 — Real images (9d3bd3f).** Token logos from CoinGecko `image_url` (server `core/tokenImage.js` allowlists the CoinGecko CDN; wallet, search, movers, watchlist, new pools and the mint lookup carry `imageUrl`); client `components/TokenIcon.jsx` (lazy, `no-referrer`, monogram fallback) in holdings, chart chips, trade and watchlist choices, watchlist and new pools. CC0 mixing-desk hero photo (`components/HeroImage.jsx`, `public/images/mixing-desk.webp`) on Listen and Try it. Credits in `docs/IMAGE_CREDITS.md`, PRD §16. Pro key verified (§11 task 10 done). Tests: `server/test/tokenImage.test.js`.
- **2026-12-10 — Sidebar + motion.** Phones get a slide-in sidebar (Menu button, focus to first link, Escape returns focus, closes on navigation); nav icons; an amber level indicator slides to the current page; the logo bars move like a level meter only while sound is live (chart playing, radio on, listening); chart trace scans in, allocation meter fills, wallet total counts up (screen readers get the final value); one staggered card rise on load. All motion off under reduced motion. Tests: 460 passed; verify exit 0; axe 0 violations incl. open drawer. Recordings in project files `screenshots/motion/`.
- **2026-12-10 — Frontend rebrand.** New `styles.css` (graphite + amber, Geist), `components/{Key,BrandMark,WalletReadout,ChartTrace}.jsx`, `core/summary/display.js`, sidebar layout and card grid in screens. Tests: 458 passed; verify exit 0. Chromium axe: 0 violations on all 6 routes, light and dark, at 390 and 1440 px, no overflow. Screenshots in project files `screenshots/rebrand/`.
- **2026-12-11 — Deploy + sign-in fix.** Live at https://earshot-sol.vercel.app (API on Render). Sign-in failures were only spoken, never shown, and every wallet error was called a cancel. Now `useSession` keeps a visible status under the sign-in button (connecting, waiting for signature, or the error), says the wallet's own error text, and the signature is normalised with `Uint8Array.from`. Live check: headless Chromium with a Wallet Standard test wallet signs in end to end. Tests: 467 passed (server 178, client 289); verify exit 0.
- **2026-12-10 — Phase 9 F13 done (New pool radar); Phase 9 complete.** Server: `core/newPools.js`, `newPools()` in `providers/coingeckoMarket.js`, `GET /v1/market/new-pools`. Client: `core/newPools/poolText.js`, `hooks/useNewPoolRadar.js`, `components/NewPoolPanel.jsx` on Listen and Try it; voice "pool radar on/off", "any new pools". Tests: 458 passed (server 177, client 281); verify exit 0. Live on `/try`: radar read 3 of 20 real new pools with liquidity and age; axe 0 violations, no overflow at 390px. PRD §16: 1 entry; §11.3 row. README and REAL_VS_MOCKED updated.
- **2026-12-10 — Phase 9 F12 done (Ask your wallet) + chart pool fix.** Server: `routes/history.js` (`GET /v1/me/swaps`), `storage/quiet.js`, `swaps` in stores, swap execute records landed swaps, `core/chartPool.js`. Client: `core/ask/*`, `core/parser/askIntents.js`, `hooks/useAsk.js`. Found live: SOL's "week" chart used a 1-day-old fake-liquidity pool and held only 24 h; now the busiest pool old enough for the range is used (SOL week: 42 candles from 3 Dec, −11%). Tests: 448 passed (server 175, client 273); verify exit 0. Live on `/try`: best token today/week, biggest holding, Try-it swap refusal, unknown question → list. PRD §14 + §16: 2 entries. Next: F13.
- **2026-12-10 — Phase 9 F11 done (Share the sound).** Client: `core/share/{renderMelody,wav,coverCard,config}.js`, `core/sonify/voices.js` (shared with playback), `share/{coverImage,download}.js`, `hooks/useShareSound.js`; Save sound / Save cover card buttons after a chart plays; voice "save the sound", "save the cover". Tests: 424 passed (server 166, client 258); verify exit 0. Live in Chromium: JUP week saved as a 7.3 s WAV (22.05 kHz) and a PNG card with real data and the CoinGecko line. PRD §16: 1 entry; §11.3 grammar row. Next: F12.
- **2026-12-10 — Phase 8 done + Checkpoint C (4f7e153).** Deploy config: `vercel.json`, `render.yaml`, `TRUST_PROXY_HOPS` (server `config.js`, `app.js`). Chart summary stays on screen after play. README rewritten (judge path, screenshots, safety lab, limits, deploy). Real screenshots at 390px in `docs/screenshots/`. Tests added: `server/test/custody.test.js` (INV-8), `client/test/operable.test.jsx` (INV-7, INV-8 on every screen). Audit: axe 0 violations on every screen in Chromium (light + dark, 390px), keyboard walk with no trap. Checkpoint C review (inline): every `/v1/me/*` route requires the session; read-only quotes can never be executed; no stack traces or secrets in responses; client reads only `VITE_API_URL`. Gap found and fixed: INV-7 and INV-8 had no explicit tests. Tests: 412 passed (server 166, client 246); verify exit 0; clean clone + `npm ci` + verify exit 0. PRD §16: 4 entries; §30 items the agent can check are ticked. Next: Phase 9.
- **2026-12-10 — Phase 7 done.** Server: `core/streak.js`, `routes/brief.js`, `briefs` in stores. Client: `core/brief/briefText.js`, `hooks/useBrief.js`, `components/BriefPanel.jsx` on Listen and Try it; B shortcut. All shortcuts now work (no "not built yet" left). Tests: 397 passed (server 163, client 234); verify exit 0. PRD §16: 4 decisions (route name fixed to `/v1/me/brief`). Next: Phase 8.
- **2026-12-10 — Phase 6 done.** Server: `providers/{jupiterHttp,jupiterTrigger}.js` (shared 1 req/s Jupiter queue), `services/{triggerAuth,orderService,orderDraft}.js`, `routes/orders.js`, `orders` in stores. Client: swap engine generalised to `hooks/trade/*` (one state machine for swap, limit order and cancel), `core/trade/orderText.js`, `hooks/useOrders.js` (list + fill announcements), `components/{TradePanel,OrdersPanel}.jsx`. Tests: 385 passed (server 156, client 229); verify exit 0. Live: Jupiter login, vault registration and order history through `/v1/me/orders*` with a throwaway key. PRD §16: 7 decisions. Manual task #5 is ready. Next: Phase 7.
- **2026-12-10 — Phase 5 done + Checkpoint B.** Server: `providers/jupiter.js`, `core/{requestGate,transactionMessage}.js`, `services/{swapService,swapQuote}.js`, `routes/swap.js`, strict token matching for trades, token decimals in metadata. Client: `core/trade/*` (state machine, read-back, units, amount), `hooks/{useSwap,useSwapSigning,resolveSwap}.js`, `components/SwapPanel.jsx`, Trade screen, Enter = confirm, "choose N". Checkpoint B review found and fixed: (1) a timed-out execute would have said "nothing was sent" although the swap may have landed — now says the result is unknown and to check the wallet; (2) a swap started in Try it could be re-quoted for the real wallet after leaving Try it — any open swap is now dropped when the mode or session changes; (3) a held Enter key could count as two confirmations — confirms need 600 ms between attempts. Also fixed `npm run dev` crashing when there is no `.env` file. Tests: 363 passed (server 140, client 223); verify exit 0; axe 0 serious with a read-back shown. Live: `/try` lab 1 ("You only have 0.006557436 SOL. Nothing was sent."), lab 5 (PEPE: 5 options read), lab 7, two Enters → read-only end; real read-back for a pasted wallet: "Swap 5 USDC, worth about $5.00, for about 25.16 JUP …". PRD §16: 9 decisions. Next: Phase 6.
- **2026-12-10 — Phase 4 done.** Client: `core/parser/*`, `speech/recognizer.js`, `hooks/{useCommandRouter,useVoiceInput,useVoiceRate}.js`, `components/CommandBar.jsx`, `screens/CarScreen.jsx`, fixture `parser-cases.json`. Tests: 307 passed (server 115, client 192); verify exit 0. PRD §16: confidence scope, command box, empty buy-order amount. Limitation: real microphone input can't be tested in the cloud sandbox (manual task #6 covers it). Next: Phase 5.
- **2026-12-10 — Phase 3 done.** Server: `core/soundIdentity.js`, `routes/{watchlist,prices}.js`, trending in `providers/coingeckoMarket.js`, `watchlists` in stores. Client: `core/alerts/*`, `core/sound/identities.js`, `core/radio/*`, `audio/{alertSounds,radioEngine}.js`, `hooks/{useWatchlist,useAlerts,useRadio,usePolling,useThreshold,useAppState}.js`, `components/{WatchlistPanel,RadioPanel}.jsx`, alert threshold in Settings. Tests: 228 passed (server 115, client 113); verify exit 0. PRD §16: alert polling design, watchlist size, radio data, shortcut focus rule. Limitation: a real ≥3% move could not be waited for in-session; alert firing is proven on a simulated crossing. Next: Phase 4.
- **2026-12-10 — Phase 2 done.** Server: `providers/coingeckoMarket.js`, `core/tokenMatch.js`, `routes/market.js`. Client: `core/sonify/*`, `core/tokens.js`, `audio/{audioEngine,melodyPlayer}.js`, `hooks/{useChartListening,resolveToken}.js`, `components/ChartPanel.jsx`, fixtures `ohlcv-week.json` + locked `ohlcv-week.expected-notes.json`. Tests: 197 passed (server 103, client 94); verify exit 0. PRD §16: chart ranges, token search ambiguity rule. Act "Hear the market" is ready to record (manual task #8). Next: Phase 3.
- **2026-12-10 — Checkpoint A (Opus review of Phases 0–1).** Found and fixed: (1) a signed-in user's wallet listening failed when the database was down — sessions now fail open to "not signed in" for public routes and `storage_unavailable` for private ones; (2) cross-site state-changing requests (e.g. a forged sign-out) — writes from any origin other than `CLIENT_ORIGIN` now get `not_authorized`; (3) unexpected-error logs included the URL path, which can hold a pasted wallet address — logs now keep only the route family (`/v1/wallet`). 4 tests added; 164 passed; verify exit 0.
- **2026-12-10 — Phase 1 done.** Server: `src/auth/*`, `src/storage/*`, `src/providers/{solana,coingecko,http}.js`, `src/services/walletService.js`, `src/routes/{auth,me,wallet}.js`, `src/middleware/{session,rateLimit}.js`, `src/core/{base58,address,units,profile}.js`. Client: `api/earshotApi.js`, `wallet/walletStandard.js`, `hooks/{useSession,useWalletListening}.js`, `core/summary/*`, `components/{WalletPanel,HoldingsTable,AccountControls,AddressForm}.jsx`. Tests: 160 passed (server 85, client 75) incl. challenge valid/expired/replayed/wrong signer, INV-10 two users (in memory and real MongoDB engine), INV-4, INV-5, INV-6, summary builder; `npm run verify` exit 0; Chromium axe 0 violations on `/try` at 390px with real data. PRD §16: RPC method change, wallet route partial pricing, demo resolution, rate limit scope. Manual tasks added: #11, #12. Next: Checkpoint A, then Phase 2.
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
| 4 | Real swap test with a small amount: open https://earshot-sol.vercel.app/trade, sign in (K), say or type "swap 0.02 SOL to USDC", listen, press Enter twice, approve in the wallet; then tell me the signature it reads out | No | Phase 5 | Open — ready now |
| 5 | Real limit order create + cancel (about $12): open https://earshot-sol.vercel.app/trade, sign in, say or type "buy 12 dollars of SOL if it drops to 20" (needs 12 USDC). Sign the Jupiter login message once, listen, Enter twice, approve. Then "read my orders", "cancel order 1", Enter twice, approve. Tell me the order ID it reads | No | Phase 6 | Open — ready now |
| 6 | NVDA / VoiceOver walkthrough | No | Phase 8 | Open |
| 7 | Deploy client + server (guide below) | No | Phase 8 | Done 2026-12-11: client https://earshot-sol.vercel.app (Vercel, auto-deploys `main`), API https://earshot-wallet-api.onrender.com (Render free plan: first request after idle can take ~1 min) |
| 8 | Record the demo video (PRD §22) | No | Phase 8 | Open |
| 9 | Add `SESSION_SECRET` (any long random string, e.g. from `openssl rand -hex 32`) and `CLIENT_ORIGIN` (the deployed client URL) to the cloud env and the deploy host | No (local dev/tests generate their own) | Deploy | Done on Render 2026-12-11 (CORS allows exactly https://earshot-sol.vercel.app). Cloud env still uses generated values, which is fine |
| 11 | Check MongoDB Atlas allows connections from the deploy host (Atlas → Network Access → add the host's IP, or 0.0.0.0/0 for the hackathon), then open `/health` and sign in once | No | Deploy | Done 2026-12-11: live sign-in with a throwaway key wrote a session to Atlas and read it back |
| 12 | Optional: pick a demo wallet with more tokens (5–10 well-known Solana tokens) for a richer Try-it demo, and update `DEMO_WALLET_ADDRESS` | No | Phase 8 | Open |
| 13 | Phone test: on Android Chrome open https://earshot-sol.vercel.app/settings, press Sign in, pick your wallet, come back, press "Sign the message", approve. On iPhone Safari press Sign in, then "Open in Phantom", and sign in inside Phantom. Also try Add to Home Screen / Install app on both. Tell me what happened | No | Now | Open — ready after this push deploys |
| 10 | Swap the CoinGecko demo key for the hackathon Pro key (`COINGECKO_API_TIER=pro`) — unlocks token OHLCV | Done | Phase 2 | Done 2026-12-10: tier `pro` in the build container, `npm run check:providers` all pass (token OHLCV HTTP 200). Set the same two vars on Render when deploying |

### Deploy guide (task 7)

1. **API on Render.** Go to https://dashboard.render.com → New → Blueprint → pick the `london160771/earshot` repo. Render reads `render.yaml` and creates `earshot-wallet-api` (`earshot-api.onrender.com` is taken by someone else).
2. When Render asks for env values, paste the same values you use in the cloud env: `COINGECKO_API_KEY`, `COINGECKO_API_TIER`, `SOLANA_RPC_URL`, `JUPITER_API_KEY`, `MONGODB_URI`, `DEMO_WALLET_ADDRESS`. Leave `SESSION_SECRET` (Render makes one) and `TRUST_PROXY_HOPS` (already 2). Skip `CLIENT_ORIGIN` for now.
3. Wait for the deploy, then open `https://<your-render-name>.onrender.com/health`. It should say `"ok": true`.
4. **Client on Vercel.** `vercel.json` already points `/api` at `earshot-wallet-api.onrender.com`. If Render gives a different host, change it there.
5. Done 2026-12-11: Vercel project `earshot` created and linked, `VITE_API_URL=/api` set; every push to `main` deploys. (Manual way: https://vercel.com/new → import `london160771/earshot`. Keep the root folder as the repo root (Vercel reads `vercel.json`). Add one env var: `VITE_API_URL` = `/api`. Deploy.)
6. Copy the Vercel URL (for example `https://earshot.vercel.app`). In Render → `earshot-wallet-api` → Environment, set `CLIENT_ORIGIN` to that URL exactly (no trailing slash). Save; Render redeploys.
7. MongoDB Atlas → Network Access → Add IP Address → `0.0.0.0/0` (task 11).
8. Open the Vercel URL: check `/try` plays the wallet, then sign in once on `/` with your wallet.
9. Put the live URL in README line 9 and PRD §31, or tell me the URL and I will.

