# Real vs. mocked — Earshot

Stated plainly. The UI banner always shows the mode: **`REAL · SOLANA MAINNET`** or **`TRY IT · READ-ONLY`**.

**Status: build in progress. This table shows the plan; the Proof column fills in as each part is verified.**

| Part | Real or mocked | Proof |
|---|---|---|
| Wallet holdings (Solana mainnet RPC, Token + Token-2022) | Real | `server/src/providers/solana.js`; demo wallet read from mainnet on 2026-12-10 |
| Prices (CoinGecko onchain API) | Real | `server/src/providers/coingecko.js`; tokens without a price are announced as "price unavailable" |
| Charts (CoinGecko onchain OHLCV) | Real | `server/src/providers/coingeckoMarket.js`; KIMCHI, Bonk and JUP charts played from live data on 2026-12-10 |
| Movers / trending (CoinGecko trending pools) | Real | `/v1/market/movers`; Market Radio played from live trending data on 2026-12-10 |
| Sound alerts | Real prices, real threshold check | Fired in tests on a simulated move (`client/test/watchlistUi.test.jsx`); a real 3% move depends on the market |
| Swaps (Jupiter Swap API v2, mainnet) | Real code path, real quotes; not yet run with real money (Adesope's test pending) | Live read-only quote and read-back checked on `/try` on 2026-12-10; [tx signature after the real test] |
| Limit orders (Jupiter Trigger API v2, mainnet) | Real code path; Jupiter login, vault and order history checked live; not yet run with real money (Adesope's test pending) | [order ID after the real test] |
| Share the sound (F11) | Real: the WAV and cover card are made in the browser from the same live chart you just heard | Saved from a live JUP week chart in Chromium on 2026-12-10; `client/test/share*.test.*` |
| Ask your wallet (F12) | Real: wallet and charts from live data; swap answers come from Earshot's own record of swaps it executed, and say so | `client/test/ask*.test.*`, `server/test/history.test.js`; answered live on `/try` on 2026-12-10 |
| New pool radar (F13) | Real: CoinGecko new pools, shared 60 s cache | Live on `/try` on 2026-12-10 (20 pools, name, liquidity, age); `server/test/newPools.test.js` |
| Stocks and real-world assets (F14) | Real: CoinGecko RWA, coin and onchain prices, liquidity and pools; Jupiter quotes; shared 60 s cache | Live list and a read-only NVIDIA quote with read-back on `/try` on 2026-12-12; `server/test/rwa*.test.js`, `client/test/rwa*.test.*`; real-money buy on 2026-12-14 via Phantom: about 0.0174 SOL → 0.00775 NVDAx (about $1), tx  |
| Markets screen and other-issuer check (Phase 11) | Real: every Solana version CoinGecko lists for the 7 RWA assets is priced live and warned as "not listed" | Live check of Ondo NVIDIA, VNX gold and Securitize NVIDIA on 2026-12-13; `server/test/rwa.test.js` "other issuers" |
| Try-it mode | Real data, read-only: demo wallet or any pasted address, no signing, pasted address not stored | `/try`; `client/test/listening.test.jsx` |
| Sign in with Solana | Real: one signed message, no transaction, no fee; sessions in MongoDB | `server/test/auth.test.js`, `server/test/mongoStore.test.js` |
| Test fixtures | Used only in automated tests, never shown in the app | `server/test/**`, `client/test/**` |

**Fallbacks:** if a provider fails, Earshot says so ("price unavailable", "try again in a moment"). It never shows made-up numbers.

**Not tested yet:** Earshot has not yet been tested with blind users. It was designed from published research with blind users.

**Not built yet:** see `ROADMAP.md`.

This file, the UI banners, PRD §17 and the code agree. An honest "not yet" beats a fake green badge.
