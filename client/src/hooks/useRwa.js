import { useCallback, useRef, useState } from 'react';
import { ApiError, earshotApi } from '../api/earshotApi.js';
import { spokenError } from '../core/errorEnvelope.js';
import { RWA_TEXT, detailAnnouncement, listAnnouncement } from '../core/rwa/rwaText.js';

export function useRwa({ announce }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('idle');
  const disclosedRef = useRef(false);

  const fail = useCallback(
    (err) => {
      setStatus('error');
      announce(err instanceof ApiError ? spokenError(err.envelope) : 'Something went wrong.', {
        assertive: true,
      });
    },
    [announce],
  );

  const withDisclosure = useCallback((text) => {
    if (disclosedRef.current) return text;
    disclosedRef.current = true;
    return `${text} ${RWA_TEXT.disclosure}`;
  }, []);

  const load = useCallback(async () => {
    setStatus('loading');
    const next = await earshotApi.getRwa();
    setData(next);
    setStatus('ready');
    return next;
  }, []);

  const refresh = useCallback(() => load().catch(() => setStatus('error')), [load]);

  const hearAll = useCallback(async () => {
    try {
      announce(withDisclosure(listAnnouncement(await load())));
    } catch (err) {
      fail(err);
    }
  }, [announce, load, fail, withDisclosure]);

  const hearMint = useCallback(
    async (mint) => {
      try {
        announce(withDisclosure(detailAnnouncement(await earshotApi.getRwaAsset(mint))));
      } catch (err) {
        fail(err);
      }
    },
    [announce, fail, withDisclosure],
  );

  const hearOne = useCallback(
    async (query) => {
      try {
        const found = await earshotApi.searchTokens(query.trim(), { purpose: 'trade' });
        const mint = found.status === 'one' ? found.token.mint : null;
        const listed = mint ? await earshotApi.getRwaAsset(mint).catch(() => null) : null;
        if (!listed) return announce(`${query.toUpperCase()} ${RWA_TEXT.notListed}`);
        announce(withDisclosure(detailAnnouncement(listed)));
      } catch (err) {
        if (err instanceof ApiError && err.envelope.code === 'unknown_token')
          return announce(`${query.toUpperCase()} ${RWA_TEXT.notListed}`);
        fail(err);
      }
    },
    [announce, fail, withDisclosure],
  );

  return { data, status, refresh, hearAll, hearOne, hearMint };
}
