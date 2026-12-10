# Real vs. mocked — Earshot

Stated plainly. The UI banner always shows the mode: **`REAL · SOLANA MAINNET`** or **`TRY IT · READ-ONLY`**.

**Status: build in progress. This table shows the plan; the Proof column fills in as each part is verified.**

| Part | Real or mocked | Proof |
|---|---|---|
| Wallet holdings (Solana mainnet RPC) | Real (planned) | [ ] |
| Prices, charts, movers (CoinGecko API) | Real (planned) | [ ] |
| Swaps (Jupiter Swap API v2, mainnet) | Real (planned) | [tx signature] |
| Limit orders (Jupiter Trigger API v2, mainnet) | Real (planned) | [order ID] |
| Try-it mode | Real data, read-only: demo wallet or any pasted address, no signing, pasted address not stored | [ ] |
| Test fixtures | Used only in automated tests, never shown in the app | [test file names] |

**Fallbacks:** if a provider fails, Earshot says so ("price unavailable", "try again in a moment"). It never shows made-up numbers.

**Not tested yet:** Earshot has not yet been tested with blind users. It was designed from published research with blind users.

**Not built yet:** see `ROADMAP.md`.

This file, the UI banners, PRD §17 and the code agree. An honest "not yet" beats a fake green badge.
