export const DOMINANCE_RATIO = 100;

function normalize(symbol) {
  return (symbol ?? '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
}

function rank(a, b) {
  if (a.listed !== b.listed) return a.listed ? -1 : 1;
  return b.liquidityUsd - a.liquidityUsd;
}

export function matchSymbol(tokens, query) {
  const wanted = normalize(query);
  return tokens.filter((t) => wanted && normalize(t.symbol) === wanted).sort(rank);
}

export function resolveCandidates(candidates, { strict = false } = {}) {
  if (candidates.length === 0) return { status: 'none', candidates };
  if (candidates.length === 1) return { status: 'one', token: candidates[0], candidates };
  const [top, second] = candidates;
  const onlyListed = top.listed && !second.listed;
  const dominant =
    top.liquidityUsd >= second.liquidityUsd * DOMINANCE_RATIO && top.liquidityUsd > 0;
  if (onlyListed || (dominant && !strict)) return { status: 'one', token: top, candidates };
  return { status: 'many', candidates };
}
