import { useCallback, useEffect, useState } from 'react';
import { ApiError, earshotApi } from '../api/earshotApi.js';
import { WATCHLIST_STORAGE_KEY } from '../config.js';
import { spokenError } from '../core/errorEnvelope.js';
import { nextFreeSoundId } from '../core/sound/identities.js';
import { readLocal, writeLocal } from '../storage/localStore.js';

const FULL = 'Your watchlist is full. Stop watching a token first.';

export function useWatchlist({ session, announce }) {
  const [localItems, setLocalItems] = useState(() => readLocal(WATCHLIST_STORAGE_KEY, []));
  const [remoteItems, setRemoteItems] = useState([]);
  const items = session ? remoteItems : localItems;

  useEffect(() => {
    if (!session) return;
    earshotApi
      .getWatchlist()
      .then((body) => setRemoteItems(body.items))
      .catch((err) => announce(spokenError(err.envelope)));
  }, [session, announce]);

  const saveLocal = useCallback((next) => {
    writeLocal(WATCHLIST_STORAGE_KEY, next);
    setLocalItems(next);
  }, []);

  const add = useCallback(
    async (token) => {
      try {
        if (session) {
          setRemoteItems((await earshotApi.addWatch(token.mint)).items);
        } else if (!items.some((i) => i.mint === token.mint)) {
          const soundId = nextFreeSoundId(items.map((i) => i.soundId));
          if (soundId === null) return announce(FULL);
          saveLocal([
            ...items,
            {
              mint: token.mint,
              symbol: token.symbol ?? null,
              name: token.name,
              imageUrl: token.imageUrl ?? null,
              soundId,
            },
          ]);
        }
        announce(`Watching ${token.name}.`);
      } catch (err) {
        announce(err instanceof ApiError ? spokenError(err.envelope) : FULL, { assertive: true });
      }
    },
    [session, items, announce, saveLocal],
  );

  const remove = useCallback(
    async (item, name) => {
      try {
        if (session) setRemoteItems((await earshotApi.removeWatch(item.mint)).items);
        else saveLocal(items.filter((i) => i.mint !== item.mint));
        announce(`Stopped watching ${name}.`);
      } catch (err) {
        announce(spokenError(err.envelope), { assertive: true });
      }
    },
    [session, items, announce, saveLocal],
  );

  return { items, add, remove };
}
