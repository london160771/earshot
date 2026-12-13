<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/earshot-logo-dark.svg" />
  <img src="docs/brand/earshot-logo-light.svg" alt="Earshot" height="48" />
</picture>

# Earshot

**Hear the market.**

Earshot is an audio-first trading app on Solana. Hear and trade tokenized stocks, treasuries, gold and crypto by voice, with every deal read back before you sign.

Ask "check NVIDIA" and hear its price, how far it is from its average tokenized price, and how much liquidity it has. Say "buy 5 dollars of NVIDIA" and hear the full deal before your wallet opens. You confirm twice, or three times if the token looks thin or off-price. Prices are live from CoinGecko and trades go through Jupiter. Built blind-first, useful for everyone.

> Built for the **Long Tail** hackathon (CoinGecko API × Superteam, Solana) — Consumer Apps track. Every planned feature (P0 and P1) is built, tested and live at [earshot-sol.vercel.app](https://earshot-sol.vercel.app). Real-money swap and limit-order runs are still to be done by the team (see [REAL_VS_MOCKED.md](REAL_VS_MOCKED.md)).

[Live app](https://earshot-sol.vercel.app) · [Markets](https://earshot-sol.vercel.app/markets) · [Try it](https://earshot-sol.vercel.app/try) · [Guides](https://earshot-sol.vercel.app/docs) · [Demo video](#)

## The problem

Crypto promised money for everyone, then built it for people who can see. Prices are charts, wallets are unlabelled buttons, and every signature is a pop-up you must see to trust. Sighted traders are stuck too — chained to charts all day.

Now stocks, gold and US treasuries trade on Solana around the clock as tokens. They are still charts and pop-ups, and the same stock can have several tokens: on 12 Dec, NVIDIA's xStocks token had about $4 million of liquidity, while Ondo's had about $1,600 and traded nearly 4% above the average.

## What it does

`LISTEN → UNDERSTAND → DECIDE → HEAR IT BACK → CONFIRM TWICE`

- **Trade the real world (Markets)** — tokenized NVIDIA, Tesla, Apple, Alphabet, S&P 500 and Nasdaq 100 funds, gold and US treasuries (USDY) on Solana, in one place. Hear each one's price against its average tokenized price and its liquidity, then buy by voice or with one button, with the full read-back and two confirmations — three when the token is thin or off-price. Other issuers' versions of the same stock get the same check, and Earshot names the safer one.
- **Hear your wallet** — a spoken summary of what you hold and how it moved.
- **Hear a chart** — any Solana token's day, week or month as a short melody, plus a spoken summary.
- **Sound alerts & Market Radio** — each token you watch has its own sound; hear moves without looking.
- **Voice commands** — rule-based, no AI guessing with your money. Keyboard always works too.
- **Safe swaps & limit orders** — read back in plain words, then you confirm twice before your wallet opens.
- **Morning Earful** — a spoken brief under 60 seconds from live data, with a daily streak.
- **Share the sound** — save any chart's melody as a WAV plus a cover card image.
- **Ask your wallet** — fixed questions: best or worst token today or this week, biggest holding, what you swapped today or yesterday.
- **New pool radar** — hear new Solana pools (name, liquidity, age) as they appear. No buy button.
- **Car and gym mode** — one big push-to-talk button.
- **Guides** — a Docs page with one onboarding guide for blind and screen reader users and one for sighted users.

## Judge path, 60 seconds

Earshot starts in **screen reader mode**, where it stays silent and your screen reader speaks. If you don't use a screen reader, open **Settings and help** first and choose **Built-in voice mode** so Earshot talks. Chart melodies play in both modes, and every reply is also shown under the command box.

1. Open **Try it** (`/try`) — the demo wallet loads, and the stocks and real-world assets list is at the top.
2. Press **T** — hear tokenized stocks, gold and treasuries, each with its price against the average tokenized price and its liquidity. Type "check NVIDIA" to hear its biggest pool.
3. Type "swap 0.5 USDC to NVIDIA" — a real Jupiter quote read back with the issuer, the price gap, liquidity and your share of the pool. Press Enter once (it waits), then again (Try it explains that signing needs a connected wallet). Escape cancels at any point.
4. Press **W** — hear the wallet. Press **C**, pick a token, pick **week** — hear the chart.
5. Press **B** — hear the Morning Earful: wallet, watchlist and today's top Solana movers in under a minute.
6. Open **Markets** (`/markets`) — the same list with a Buy button per asset, next to the trade panel. Signed in, this is where you buy for real.
7. Press **M** — car and gym mode: one big button, voice only.

| Hear your wallet | Hear a chart | Safe swap read-back | Car and gym mode |
|---|---|---|---|
| ![Wallet summary on Try it](docs/screenshots/hear-wallet.png) | ![JUP week chart summary](docs/screenshots/hear-chart.png) | ![Swap read-back from a real Jupiter quote](docs/screenshots/safe-swap-read-back.png) | ![Car mode talk button](docs/screenshots/car-mode.png) |

Screenshots are from the running app with live mainnet and CoinGecko data (10 Dec 2026).

## Getting started

The in-app [Docs page](https://earshot-sol.vercel.app/docs) has two guides.

- **Blind and screen reader users:** the first minute on Try it, screen reader mode compared with built-in voice mode, every keyboard shortcut, every voice command, signing in, how a safe swap works step by step, and how to hear and trade stocks and real-world assets.
- **Sighted users:** turning on the voice, connecting a wallet, and a tour of Listen (including stocks and real-world assets), Trade and Car and gym mode.

The voice commands on that page come from one list that a test runs through the real parser, so the guide always matches what Earshot understands.

Connecting a wallet: press **K** (or **Sign in with your wallet**), pick Phantom, Solflare or Backpack, and sign one plain message. It is free and sends no transaction. Your watchlist, alert level and speech settings are then saved under your wallet.

On a phone: Earshot is an installable app (Install app in Chrome, or Share → Add to Home Screen in Safari). On Android, Sign in opens your installed wallet app through Solana Mobile Wallet Adapter; come back and press **Sign the message**. On iPhone, Sign in offers **Open in Phantom / Solflare / Backpack**, which reopens Earshot inside that wallet's browser to sign in. Not yet tested on a real phone.

## What's real

Mainnet wallet reads, real CoinGecko data, real Jupiter swaps and limit orders. See [REAL_VS_MOCKED.md](REAL_VS_MOCKED.md).

## How it uses CoinGecko API

- **Onchain token prices** (`/onchain/simple/networks/solana/token_price/…`) price every holding, with 24-hour change. Tokens CoinGecko can't price are announced as "price unavailable", never guessed.
- **Token names and symbols** (`/onchain/networks/solana/tokens/multi/…`) so Earshot can say "Bonk" instead of a mint address.
- **Onchain OHLCV** turns any token's day, week or month into a melody: the token's own OHLCV on the paid plan, or its top pool's OHLCV (`/onchain/networks/solana/pools/{pool}/ohlcv/…?token={mint}`) on the demo plan. Long-tail tokens work too.
- **Trending pools** (`/onchain/networks/solana/trending_pools`) drive Market Radio's market mode and the Morning Earful's top movers.
- **New pools** (`/onchain/networks/solana/new_pools`) drive the new pool radar (one shared call a minute for all users).
- **USD values in every trade read-back** ("1 SOL, worth about $59") and the $10 limit-order minimum check use CoinGecko prices. With no price, Earshot refuses rather than guess.
- **Pool search** (`/onchain/search/pools`) turns a spoken name like "bonk" into a mint address. If several real tokens share a name, Earshot reads the options and asks.
- **Token logos** come from the `image_url` in CoinGecko's token data, loaded from CoinGecko's image CDN (allowlisted on the server). Tokens without one get a letter monogram.
- **RWA endpoints** (`/rwas/markets?ids=…`) give the average tokenized price for each stock, fund and gold, used as the reference; treasuries use the coin price (`/simple/price`). The same onchain price call adds `include_total_reserve_in_usd` and `include_24hr_vol` for liquidity and volume, and `/onchain/networks/solana/tokens/{mint}/pools` gives the biggest pool. CoinGecko does not give the stock exchange price, so Earshot always says "average tokenized price", never "stock price".
- Responses are cached on the server and shared by every user (prices 30 s, charts 5 min, names 1 h). The API key never leaves the server.


## How it uses Solana

- **Reads real mainnet wallets**: SOL balance plus every SPL token from both the Token and Token-2022 programs (so xStocks are included).
- **Sign in with Solana**: you sign one plain message in your own wallet (no transaction, no fee). Your settings are stored under your wallet, and nobody else can read or change them.
- Wallets are found through the Wallet Standard (Phantom, Solflare, Backpack). Earshot never sees your keys.
- **Swaps** use the Jupiter Swap API v2 (`/order` then `/execute`). Earshot reads back amount, dollar value, expected and minimum output, slippage, price impact and fees, then needs two separate confirmations (three above 5% price impact) and a quote younger than 30 seconds before your wallet opens. The last confirm checks a fresh price: if it is more than 0.5% worse than what you heard, Earshot reads the new deal back and asks again.
- **Limit orders** use the Jupiter Trigger API v2: a one-time Jupiter login (a signed message, no fee), then the same read-back and double confirmation before your wallet signs the deposit. Orders under $10 are refused before anything is signed.

## Safety lab

Real requests through the real code, each one blocked:

| Try | What Earshot does |
|---|---|
| "Swap 10 SOL to USDC" holding 1 SOL | "You only have 1 SOL. Nothing was sent." |
| Press Enter once after the read-back | Still waiting: "Press Enter again…" — no wallet request |
| Wait 31 s, then confirm | The old quote is dropped; a new one is read back |
| "Swap fifteen SOL" heard with low confidence | "I heard 15 SOL. I'm not sure. Please say the amount again." |
| "Swap 1 SOL to PEPE" (several tokens share the name) | Reads the options; you say "choose 2" |
| A $2 limit order | "That order is worth about $2.00. Jupiter's minimum is $10." |
| Escape mid-flow | "Cancelled. Nothing was sent." |
| Buy a curated stock token that trades over 5% off its average or has under $50k liquidity | Warning read first; a third confirmation is needed |

## Limits (honest)

- Real-money swap and limit-order runs on mainnet are still to be done by the team.
- Alerts, radio and fill announcements work while the Earshot tab is open; there is no background service.
- Voice input works in Chrome, Edge and Safari (not Firefox or Brave); the keyboard and the command box always work.
- Stocks and real-world assets are a curated list of 8 Solana tokens, one per asset (the most liquid). The reference is the average price of all tokenized versions across chains and issuers, not the Nasdaq or NYSE price. Issuer rules may limit who can hold these tokens.
- On CoinGecko's demo plan, charts use each token's top pool; the paid plan adds the token's own OHLCV.

## Run it locally

Needs Node 22+.

```bash
cp .env.example .env          # fill in values (names only in the example)
npm install
npm run dev                   # API on :8787, app on :5173
npm run verify                # lint + tests + build
npm run check:providers       # one call per provider, prints pass/fail, never prints keys
```

## Deploy

Live now: the app on Vercel (`main` deploys automatically) at https://earshot-sol.vercel.app and the API on Render (free plan, so the first request after a quiet spell can take about a minute). To deploy your own copy: `vercel.json` (client, with `/api/*` proxied to the API so the sign-in cookie stays first-party) and `render.yaml` (API) are ready. Set `VITE_API_URL=/api` on the client, the API's env vars from `.env.example` on the server, and keep `TRUST_PROXY_HOPS` as set in `render.yaml`. Rate limits key on the caller address that Vercel and Cloudflare forward. Step-by-step guide: PROJECT_STATE.md §11.

## Honest note

Earshot was designed from published research with blind users. It has not yet been tested with blind users — that is our next step.

## Image credits

The hero photo is a CC0 mixing-desk photo from Wikimedia Commons. Sources and licenses for every image: [`docs/IMAGE_CREDITS.md`](docs/IMAGE_CREDITS.md).

## Roadmap

1. Test with blind and low-vision users.
2. Native mobile app with background audio.
3. More languages and voices.

More in [ROADMAP.md](ROADMAP.md).

Data by CoinGecko API.
