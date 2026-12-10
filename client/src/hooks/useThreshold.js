import { useCallback, useState } from 'react';
import { THRESHOLD_STORAGE_KEY } from '../config.js';
import { ALERT_DEFAULTS } from '../core/alerts/moveDetector.js';
import { readLocal, writeLocal } from '../storage/localStore.js';

export function useThreshold() {
  const [thresholdPct, setState] = useState(() =>
    readLocal(THRESHOLD_STORAGE_KEY, ALERT_DEFAULTS.thresholdPct),
  );
  const setThreshold = useCallback((value) => {
    setState(value);
    writeLocal(THRESHOLD_STORAGE_KEY, value);
  }, []);
  return [thresholdPct, setThreshold];
}
