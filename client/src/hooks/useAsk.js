import { useCallback } from 'react';
import { ApiError, earshotApi } from '../api/earshotApi.js';
import {
  ASK_HELP,
  answerLargest,
  answerRanking,
  answerSwaps,
  dayMoves,
  dayRange,
  weekCandidates,
  weekMoves,
} from '../core/ask/answers.js';
import { spokenError } from '../core/errorEnvelope.js';
import { NO_WALLET_TO_HEAR } from './useWalletListening.js';

const SIGN_IN_FOR_SWAPS = 'Sign in with your wallet to hear your swaps. Press K to sign in.';
const TRY_SWAPS = 'Try it is read-only, so it has no swaps. Sign in on the Listen screen to ask.';

async function optionalChart(mint) {
  try {
    return await earshotApi.getChart(mint, 'week');
  } catch {
    return null;
  }
}

async function rankingAnswer(target, { which, period }) {
  const wallet = await earshotApi.getWallet(target);
  if (period === 'day') return answerRanking(dayMoves(wallet.holdings), which, period);
  const candidates = weekCandidates(wallet.holdings);
  const charts = await Promise.all(candidates.map((h) => optionalChart(h.mint)));
  return answerRanking(weekMoves(candidates, charts), which, period);
}

export function useAsk({ announce, target, signedIn, tryMode }) {
  const answer = useCallback(
    async (intent, slots) => {
      if (intent === 'ask.unknown') return announce(ASK_HELP);
      try {
        if (intent === 'ask.swaps') {
          if (tryMode) return announce(TRY_SWAPS);
          if (!signedIn) return announce(SIGN_IN_FOR_SWAPS);
          const { swaps } = await earshotApi.getSwaps(dayRange(slots.day, Date.now()));
          return announce(answerSwaps(swaps, slots.day));
        }
        if (!target) return announce(NO_WALLET_TO_HEAR);
        if (intent === 'ask.largest') {
          const wallet = await earshotApi.getWallet(target);
          return announce(answerLargest(wallet.holdings));
        }
        return announce(await rankingAnswer(target, slots));
      } catch (err) {
        announce(err instanceof ApiError ? spokenError(err.envelope) : 'Something went wrong.', {
          assertive: true,
        });
      }
    },
    [announce, target, signedIn, tryMode],
  );

  return { answer };
}
