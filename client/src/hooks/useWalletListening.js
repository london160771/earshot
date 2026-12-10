import { useCallback, useState } from 'react';
import { ApiError, earshotApi } from '../api/earshotApi.js';
import { spokenError } from '../core/errorEnvelope.js';
import { buildWalletSummary } from '../core/summary/walletSummary.js';

export const NO_WALLET_TO_HEAR =
  'No wallet to hear yet. Press K to sign in with your wallet, or open Try it to hear the demo wallet.';

export function useWalletListening({ announce }) {
  const [state, setState] = useState({ status: 'idle', wallet: null, error: null });
  const [attributed, setAttributed] = useState(false);

  const hear = useCallback(
    async (target) => {
      if (!target) {
        announce(NO_WALLET_TO_HEAR);
        return;
      }
      setState((s) => ({ ...s, status: 'loading', error: null }));
      try {
        const wallet = await earshotApi.getWallet(target);
        setState({ status: 'ready', wallet, error: null });
        announce(buildWalletSummary(wallet, { includeAttribution: !attributed }));
        setAttributed(true);
      } catch (err) {
        const envelope = err instanceof ApiError ? err.envelope : null;
        setState({ status: 'error', wallet: null, error: envelope });
        announce(envelope ? spokenError(envelope) : 'Something went wrong. Try again.', {
          assertive: true,
        });
      }
    },
    [announce, attributed],
  );

  const clear = useCallback(() => setState({ status: 'idle', wallet: null, error: null }), []);

  return { ...state, hear, clear };
}
