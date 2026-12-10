import { earshotApi } from '../api/earshotApi.js';
import { tokenName } from '../core/summary/speakable.js';
import { findHolding } from '../core/tokens.js';

export async function resolveToken(text, holdings) {
  const holding = findHolding(holdings, text);
  if (holding)
    return {
      status: 'one',
      token: { mint: holding.mint, name: tokenName(holding), imageUrl: holding.imageUrl ?? null },
    };
  const result = await earshotApi.searchTokens(text.trim());
  if (result.status === 'one') {
    return {
      status: 'one',
      token: {
        mint: result.token.mint,
        name: tokenName(result.token),
        imageUrl: result.token.imageUrl ?? null,
      },
    };
  }
  return { status: 'many', query: text.trim(), candidates: result.candidates };
}
