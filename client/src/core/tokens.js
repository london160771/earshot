import { speakUsd, tokenName } from './summary/speakable.js';

function normalize(text) {
  return (text ?? '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
}

export function findHolding(holdings, text) {
  const wanted = normalize(text);
  if (!wanted) return null;
  return (
    holdings.find((h) => h.mint === text.trim()) ??
    holdings.find((h) => normalize(tokenName(h)) === wanted || normalize(h.name) === wanted) ??
    null
  );
}

export function describeChoices(query, candidates, ending = 'Choose one.') {
  const options = candidates.map(
    (c, i) =>
      `${i + 1}, ${c.name ?? tokenName(c)}, about ${speakUsd(c.liquidityUsd ?? 0)} in trading pools`,
  );
  return `I found ${candidates.length} tokens called ${query}: ${options.join('; ')}. ${ending}`;
}
