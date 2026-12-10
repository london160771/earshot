import { useCallback, useEffect, useMemo, useState } from 'react';
import { LIVE_REGION_RESET_MS } from '../config.js';
import { createAnnouncer } from './announcer.js';
import { AnnouncerContext } from './announcerContext.js';

function browserSynth(getRate) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return {};
  return {
    synth: window.speechSynthesis,
    createUtterance: (text) => {
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.rate = getRate();
      return utterance;
    },
  };
}

function createModeBox(initial) {
  let current = initial;
  return { get: () => current, set: (next) => (current = next) };
}

export function AnnouncerProvider({ mode, rate = 1, children }) {
  const [modeBox] = useState(() => createModeBox(mode));
  const [rateBox] = useState(() => createModeBox(rate));
  const [polite, setPolite] = useState('');
  const [assertive, setAssertive] = useState('');
  const [lastSaid, setLastSaid] = useState('');

  useEffect(() => {
    modeBox.set(mode);
    rateBox.set(rate);
  }, [modeBox, mode, rateBox, rate]);

  const [announcer] = useState(() =>
    createAnnouncer({
      getMode: modeBox.get,
      writeLiveRegion: (text, isAssertive) => {
        const write = isAssertive ? setAssertive : setPolite;
        write('');
        setTimeout(() => write(text), LIVE_REGION_RESET_MS);
      },
      ...browserSynth(rateBox.get),
    }),
  );

  const announce = useCallback(
    (text, options) => {
      setLastSaid(text);
      announcer.announce(text, options);
    },
    [announcer],
  );

  const value = useMemo(
    () => ({ announce, stop: announcer.stop, lastSaid }),
    [announce, announcer, lastSaid],
  );

  return (
    <AnnouncerContext.Provider value={value}>
      {children}
      <div
        className="visually-hidden"
        aria-live="polite"
        aria-atomic="true"
        data-testid="live-polite"
      >
        {polite}
      </div>
      <div
        className="visually-hidden"
        aria-live="assertive"
        aria-atomic="true"
        data-testid="live-assertive"
      >
        {assertive}
      </div>
    </AnnouncerContext.Provider>
  );
}
