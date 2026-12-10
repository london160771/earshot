import { useCallback, useState } from 'react';
import { SPEECH_MODE_STORAGE_KEY } from '../config.js';
import { normalizeSpeechMode } from '../core/speechModes.js';

function readStoredMode() {
  try {
    return normalizeSpeechMode(window.localStorage.getItem(SPEECH_MODE_STORAGE_KEY));
  } catch {
    return normalizeSpeechMode(null);
  }
}

export function useSpeechMode() {
  const [mode, setModeState] = useState(readStoredMode);
  const setMode = useCallback((next) => {
    const normalized = normalizeSpeechMode(next);
    setModeState(normalized);
    try {
      window.localStorage.setItem(SPEECH_MODE_STORAGE_KEY, normalized);
    } catch {
      return;
    }
  }, []);
  return [mode, setMode];
}
