# ROADMAP — Earshot

> The parking lot. Any idea that is not in the current PRD scope goes here — never into the build.
> Nothing here gets built until it moves into `PRD.md` (§26 scope + §27 phases) with Adesope's approval.

---

## 1. How to use this file

- **Agents:** when an idea comes up mid-phase, add one row to §2 and mention it in the build log. Do not build it.
- **Adesope:** review after submission. Promote an idea by adding it to the PRD, then delete its row here.

## 2. Parked ideas

| Date | Idea | Why it came up | Why parked | Value later (H/M/L) |
|---|---|---|---|---|
| 2026-12-09 | CoinGecko WebSocket for live alerts instead of 30 s polling | Faster alerts | Polling is simpler and enough for the hackathon | M |
| 2026-12-09 | Testing sessions with blind users (r/Blind, AppleVis) | Honesty rules | No testers available before the deadline | H |
| 2026-12-10 | Shared rate-limit store (e.g. MongoDB or Redis) so limits hold across server instances | Multi-user scale | One instance is enough for launch | M |
| 2026-12-12 | Stock exchange reference price (e.g. a paid Pyth or market data feed) next to the average tokenized price | F14 can only compare with CoinGecko's average tokenized price | Pyth Hermes equity prices need a paid key (HTTP 401); no time before the deadline | H |
| 2026-12-12 | More stocks and RWAs, and choosing between issuers (xStocks, Ondo, Backpack) for the same stock | F14 shows one token per asset | A curated list blocks lookalikes and unit mismatches; widen after the hackathon | M |
| 2026-12-09 | Paid Jupiter tier + more server instances for many users | Multi-user scale | Free tier is enough for launch; queue handles bursts | H |

## 3. After the hackathon / next version

**Next (most valuable, do first):**
1. Test with blind and low-vision users; fix what they find.
2. Native mobile app with background audio and lock-screen controls.
3. More languages and voices.

**Later:**
- Braille display support.
- Earshot "sonify core" + safe-trade flow as a library other wallets can embed.
- Haptic patterns for alerts on mobile.

**Probably never (and why):**
- AI deciding trades — breaks the "no guessing in the money path" rule.
- Holding user keys — breaks the no-custody rule.

## 4. Future story

- **Who will need this next:** wallets facing accessibility expectations; sighted users who want hands-free crypto.
- **Funding or follow-on:** [ ]
- **What we'd say to judges:** "Earshot proves crypto can be heard. Next, we test it with the people it was built for."
