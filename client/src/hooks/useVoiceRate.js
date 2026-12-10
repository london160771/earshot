import { useCallback, useState } from 'react';
import { VOICE_RATE_STORAGE_KEY } from '../config.js';
import { readLocal, writeLocal } from '../storage/localStore.js';

export const VOICE_RATE = Object.freeze({ min: 0.5, max: 2, step: 0.25, normal: 1 });

export function stepRate(rate, direction) {
  const next = rate + direction * VOICE_RATE.step;
  return Math.min(VOICE_RATE.max, Math.max(VOICE_RATE.min, next));
}

export function useVoiceRate() {
  const [rate, setState] = useState(() => readLocal(VOICE_RATE_STORAGE_KEY, VOICE_RATE.normal));
  const setRate = useCallback((value) => {
    setState(value);
    writeLocal(VOICE_RATE_STORAGE_KEY, value);
  }, []);
  return [rate, setRate];
}
