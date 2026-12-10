import { nextFreeSoundId } from '../sound/identities.js';

export function walletRadioTokens(watchlist, holdings) {
  const tokens = watchlist.map((i) => ({ mint: i.mint, soundId: i.soundId }));
  for (const h of holdings) {
    if (h.priceUsd === null || tokens.some((t) => t.mint === h.mint)) continue;
    const soundId = nextFreeSoundId(tokens.map((t) => t.soundId));
    if (soundId === null) break;
    tokens.push({ mint: h.mint, soundId });
  }
  return tokens;
}
