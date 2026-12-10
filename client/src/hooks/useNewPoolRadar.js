import { useCallback, useRef, useState } from 'react';
import { ApiError, earshotApi } from '../api/earshotApi.js';
import { spokenError } from '../core/errorEnvelope.js';
import {
  RADAR,
  RADAR_OFF,
  RADAR_ON,
  freshPools,
  radarAnnouncement,
} from '../core/newPools/poolText.js';
import { usePolling } from './usePolling.js';

export function useNewPoolRadar({ announce }) {
  const [on, setOn] = useState(false);
  const [result, setResult] = useState({ pools: [], checkedAt: null });
  const seenRef = useRef(null);

  const fail = useCallback(
    (err) =>
      announce(err instanceof ApiError ? spokenError(err.envelope) : 'Something went wrong.', {
        assertive: true,
      }),
    [announce],
  );

  const poll = useCallback(async () => {
    try {
      const { pools: latest } = await earshotApi.getNewPools();
      setResult({ pools: latest, checkedAt: Date.now() });
      const first = seenRef.current === null;
      const fresh = first ? latest : freshPools(latest, seenRef.current);
      seenRef.current = new Set([...(seenRef.current ?? []), ...latest.map((p) => p.pool)]);
      if (first) announce(`${RADAR_ON} ${radarAnnouncement(latest, Date.now())}`);
      else if (fresh.length > 0) announce(radarAnnouncement(fresh, Date.now()));
    } catch (err) {
      fail(err);
    }
  }, [announce, fail]);

  usePolling(poll, { enabled: on, intervalMs: RADAR.pollMs, key: 'new-pools' });

  const setRadar = useCallback(
    (next) => {
      seenRef.current = null;
      setOn(next);
      if (!next) announce(RADAR_OFF);
    },
    [announce],
  );

  const toggle = useCallback(() => setRadar(!on), [setRadar, on]);

  const hear = useCallback(async () => {
    try {
      const { pools: latest } = await earshotApi.getNewPools();
      setResult({ pools: latest, checkedAt: Date.now() });
      announce(radarAnnouncement(latest, Date.now()));
    } catch (err) {
      fail(err);
    }
  }, [announce, fail]);

  return { on, ...result, setRadar, toggle, hear };
}
