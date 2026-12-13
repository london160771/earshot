import { useCallback, useMemo, useState } from 'react';
import { ApiError, earshotApi } from '../api/earshotApi.js';
import { buildBrief, localDay } from '../core/brief/briefText.js';
import { spokenError } from '../core/errorEnvelope.js';
import { tokenName } from '../core/summary/speakable.js';

const PREPARING = 'Preparing your Morning Earful.';

async function optional(promise) {
  try {
    return await promise;
  } catch {
    return null;
  }
}

async function watchMovesFor(items) {
  if (items.length === 0) return [];
  const result = await optional(earshotApi.getPrices(items.map((i) => i.mint)));
  if (!result) return [];
  return items.map((item) => ({
    name: tokenName(item),
    change: result.prices[item.mint]?.change24hPct ?? null,
  }));
}

async function streakFor(signedIn, day) {
  if (!signedIn) return { streak: null, lastBrief: null };
  try {
    const before = await earshotApi.getBrief(day);
    const after = await earshotApi.recordBrief(day);
    return { streak: after.streak, lastBrief: before.lastBrief };
  } catch {
    return { streak: null, lastBrief: null };
  }
}

export function useBrief({ announce, target, signedIn, watchItems }) {
  const [last, setLast] = useState(null);

  const play = useCallback(async () => {
    announce(PREPARING);
    const day = localDay(new Date());
    try {
      const [wallet, moversResult, watchMoves, saved, rwaResult] = await Promise.all([
        target ? earshotApi.getWallet(target) : Promise.resolve(null),
        optional(earshotApi.getMovers()),
        watchMovesFor(watchItems),
        streakFor(signedIn, day),
        optional(earshotApi.getRwa()),
      ]);
      const assets = (rwaResult?.assets ?? []).map((a) => ({
        name: a.name,
        change: a.change24hPct,
      }));
      const movers = moversResult
        ? moversResult.movers.map((m) => ({ name: tokenName(m), change: m.change.h24 }))
        : null;
      const text = buildBrief({ day, wallet, movers, watchMoves, assets, signedIn, ...saved });
      setLast({ text, streak: saved.streak });
      announce(text);
    } catch (err) {
      announce(err instanceof ApiError ? spokenError(err.envelope) : 'Something went wrong.', {
        assertive: true,
      });
    }
  }, [announce, target, signedIn, watchItems]);

  return useMemo(() => ({ play, last }), [play, last]);
}
