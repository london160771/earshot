import { useCallback, useEffect, useMemo, useState } from 'react';
import { LIVE_REGION_RESET_MS } from '../config.js';
import { createAnnouncer } from './announcer.js';
import { AnnouncerContext } from './announcerContext.js';

function browserSynth() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return {};
  return {
    synth: window.speechSynthesis,
    createUtterance: (text) => new window.SpeechSynthesisUtterance(text),
  };
}

function createModeBox(initial) {
  let current = initial;
  return { get: () => current, set: (next) => (current = next) };
}

export function AnnouncerProvider({ mode, children }) {
  const [modeBox] = useState(() => createModeBox(mode));
  const [polite, setPolite] = useState('');
  const [assertive, setAssertive] = useState('');
  const [lastSaid, setLastSaid] = useState('');

  useEffect(() => {
    modeBox.set(mode);
  }, [modeBox, mode]);

  const [announcer] = useState(() =>
    createAnnouncer({
      getMode: modeBox.get,
      writeLiveRegion: (text, isAssertive) => {
        const write = isAssertive ? setAssertive : setPolite;
        write('');
        setTimeout(() => write(text), LIVE_REGION_RESET_MS);
      },
      ...browserSynth(),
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
