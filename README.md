# Earshot

**Hear the market.**

Earshot is an audio-first Solana wallet companion. Hear your wallet, hear any token's chart as a melody, hear market moves, and trade by voice — safely. Built blind-first, useful for everyone.

> 🚧 Build in progress for the **Long Tail** hackathon (CoinGecko API × Superteam, Solana) — Consumer Apps track.

[Live demo](#) · [Try it](#) · [Demo video](#)

## The problem

Crypto promised money for everyone, then built it for people who can see. Prices are charts, wallets are unlabelled buttons, and every signature is a pop-up you must see to trust. Sighted traders are stuck too — chained to charts all day.

## What it does

`LISTEN → UNDERSTAND → DECIDE → HEAR IT BACK → CONFIRM TWICE`

- **Hear your wallet** — a spoken summary of what you hold and how it moved.
- **Hear a chart** — any Solana token's day, week or month as a short melody, plus a spoken summary.
- **Sound alerts & Market Radio** — each token you watch has its own sound; hear moves without looking.
- **Voice commands** — rule-based, no AI guessing with your money. Keyboard always works too.
- **Safe swaps & limit orders** — read back in plain words, then you confirm twice before your wallet opens.
- **Morning Earful** — a 60-second spoken brief from live data.

## Judge path, 60 seconds

1. Open **Try it** (`/try`) — the demo wallet loads, or paste any Solana wallet address.
2. Press **W** — hear the wallet.
3. Press **C**, pick a token, pick **week** — hear the chart.
4. Press **S**, type "swap 1 SOL to USDC" — if the wallet holds less, Earshot says so and sends nothing; a smaller amount (or a pasted wallet that can cover it) gives a real Jupiter quote read back in plain words. Press Enter twice to hear that signing needs a connected wallet.

## What's real

Mainnet wallet reads, real CoinGecko data, real Jupiter swaps and limit orders. See [REAL_VS_MOCKED.md](REAL_VS_MOCKED.md).

## How it uses CoinGecko API

- **Onchain token prices** (`/onchain/simple/networks/solana/token_price/…`) price every holding, with 24-hour change. Tokens CoinGecko can't price are announced as "price unavailable", never guessed.
- **Token names and symbols** (`/onchain/networks/solana/tokens/multi/…`) so Earshot can say "Bonk" instead of a mint address.
- **Onchain OHLCV** turns any token's day, week or month into a melody: the token's own OHLCV on the paid plan, or its top pool's OHLCV (`/onchain/networks/solana/pools/{pool}/ohlcv/…?token={mint}`) on the demo plan. Long-tail tokens work too.
- **Trending pools** (`/onchain/networks/solana/trending_pools`) drive Market Radio's market mode.
- **Pool search** (`/onchain/search/pools`) turns a spoken name like "bonk" into a mint address. If several real tokens share a name, Earshot reads the options and asks.
- Responses are cached on the server and shared by every user (prices 30 s, charts 5 min, names 1 h). The API key never leaves the server.

More as features land — see PRD §15.

## How it uses Solana

- **Reads real mainnet wallets**: SOL balance plus every SPL token from both the Token and Token-2022 programs (so xStocks are included).
- **Sign in with Solana**: you sign one plain message in your own wallet (no transaction, no fee). Your settings are stored under your wallet, and nobody else can read or change them.
- Wallets are found through the Wallet Standard (Phantom, Solflare, Backpack). Earshot never sees your keys.

## Run it locally

Needs Node 22+.

```bash
cp .env.example .env          # fill in values (names only in the example)
npm install
npm run dev                   # API on :8787, app on :5173
npm run verify                # lint + tests + build
npm run check:providers       # one call per provider, prints pass/fail, never prints keys
```

## Honest note

Earshot was designed from published research with blind users. It has not yet been tested with blind users — that is our next step.

## Roadmap

1. Test with blind and low-vision users.
2. Native mobile app with background audio.
3. More languages and voices.

Data by CoinGecko API.
