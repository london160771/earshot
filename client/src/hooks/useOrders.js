import { useCallback, useMemo, useRef, useState } from 'react';
import { ApiError, earshotApi } from '../api/earshotApi.js';
import { spokenError } from '../core/errorEnvelope.js';
import { buildFillText, buildOrdersSummary, openOrders } from '../core/trade/orderText.js';
import { ORDER_POLL_MS } from '../config.js';
import { withOrderLogin } from './trade/jupiterLogin.js';
import { usePolling } from './usePolling.js';

const FILLED = 'filled';
const NEED_SIGN_IN = 'Sign in with your wallet to hear your limit orders. Press K.';

export function useOrders({ announce, auth, readOnly }) {
  const [orders, setOrders] = useState([]);
  const statesRef = useRef(new Map());

  const remember = useCallback(
    (list, { announceFills }) => {
      const previous = statesRef.current;
      if (announceFills) {
        for (const order of list) {
          if (order.state === FILLED && previous.has(order.id) && previous.get(order.id) !== FILLED)
            announce(buildFillText(order), { assertive: true });
        }
      }
      statesRef.current = new Map(list.map((o) => [o.id, o.state]));
      setOrders(list);
    },
    [announce],
  );

  const hear = useCallback(async () => {
    if (!auth.session || readOnly) return announce(NEED_SIGN_IN);
    try {
      const result = await withOrderLogin({ auth, announce }, () => earshotApi.getOrders());
      remember(result.orders, { announceFills: false });
      announce(buildOrdersSummary(result.orders));
    } catch (err) {
      announce(err instanceof ApiError ? spokenError(err.envelope) : 'Something went wrong.', {
        assertive: true,
      });
    }
  }, [auth, readOnly, announce, remember]);

  const open = useMemo(() => openOrders(orders), [orders]);

  usePolling(async () => remember((await earshotApi.getOrders()).orders, { announceFills: true }), {
    enabled: Boolean(auth.session) && !readOnly && open.length > 0,
    intervalMs: ORDER_POLL_MS,
    key: auth.session?.wallet,
  });

  return useMemo(() => ({ orders, open, hear }), [orders, open, hear]);
}
