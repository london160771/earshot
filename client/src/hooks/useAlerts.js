import { useCallback, useRef, useState } from 'react';
import { earshotApi } from '../api/earshotApi.js';
import { playAlert } from '../audio/alertSounds.js';
import { PRICE_POLL_MS } from '../config.js';
import { buildAlertText } from '../core/alerts/alertText.js';
import { ALERT_DEFAULTS, detectMoves } from '../core/alerts/moveDetector.js';
import { usePolling } from './usePolling.js';

export function useAlerts({ items, thresholdPct, engine, announce, nameOf, now = Date.now }) {
  const [enabled, setEnabled] = useState(false);
  const historyRef = useRef({});
  const mints = items.map((i) => i.mint);

  const check = useCallback(async () => {
    const { prices } = await earshotApi.getPrices(mints);
    const samples = mints.map((mint) => ({ mint, priceUsd: prices[mint]?.priceUsd ?? null }));
    const { history, alerts } = detectMoves(historyRef.current, samples, {
      now: now(),
      thresholdPct,
      windowMs: ALERT_DEFAULTS.windowMs,
    });
    historyRef.current = history;
    if (alerts.length === 0) return;
    const context = await engine.context();
    for (const alert of alerts) {
      const item = items.find((i) => i.mint === alert.mint);
      if (context) playAlert(context, item.soundId, alert.direction);
      announce(buildAlertText(nameOf(item), alert));
    }
  }, [mints, items, thresholdPct, engine, announce, nameOf, now]);

  usePolling(check, {
    enabled: enabled && mints.length > 0,
    intervalMs: PRICE_POLL_MS,
    key: mints.join(','),
  });

  const toggle = useCallback(
    (next) => {
      setEnabled(next);
      if (!next) historyRef.current = {};
      announce(next ? 'Alerts on.' : 'Alerts off.');
    },
    [announce],
  );

  return { enabled, toggle };
}
