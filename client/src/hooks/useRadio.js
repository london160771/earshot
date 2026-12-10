import { useCallback, useEffect, useRef, useState } from 'react';
import { earshotApi } from '../api/earshotApi.js';
import { createRadio } from '../audio/radioEngine.js';
import { DEFAULT_RADIO_VOLUME, MOVERS_POLL_MS, PRICE_POLL_MS } from '../config.js';
import { overallIntensity, radioMix } from '../core/radio/radioMix.js';
import { usePolling } from './usePolling.js';

const CALM_BELOW = 0.2;
const BUSY_ABOVE = 0.6;
const NOTHING_TO_FOLLOW =
  'Nothing to follow in wallet mode yet. Hear your wallet or watch a token first, or switch to market mode.';

function moodText(tokens) {
  const level = overallIntensity(tokens);
  if (level < CALM_BELOW) return 'calm';
  return level > BUSY_ABOVE ? 'very busy' : 'lively';
}

export function useRadio({ engine, announce, walletTokens }) {
  const [on, setOn] = useState(false);
  const [mode, setModeState] = useState('wallet');
  const [volume, setVolumeState] = useState(DEFAULT_RADIO_VOLUME);
  const [mood, setMood] = useState(null);
  const radioRef = useRef(null);
  const walletMints = walletTokens.map((t) => t.mint);

  const apply = useCallback((tokens) => {
    radioRef.current?.update(radioMix(tokens));
    setMood(moodText(tokens));
  }, []);

  const refreshWallet = useCallback(async () => {
    const { prices } = await earshotApi.getPrices(walletMints);
    apply(
      walletTokens.map((t) => ({
        key: t.mint,
        soundId: t.soundId,
        changePct: prices[t.mint]?.change24hPct ?? null,
      })),
    );
  }, [walletMints, walletTokens, apply]);

  const refreshMarket = useCallback(async () => {
    const { movers } = await earshotApi.getMovers();
    apply(movers.map((m, i) => ({ key: m.mint, soundId: i, changePct: m.change.h1 })));
  }, [apply]);

  usePolling(refreshWallet, {
    enabled: on && mode === 'wallet' && walletMints.length > 0,
    intervalMs: PRICE_POLL_MS,
    key: walletMints.join(','),
  });
  usePolling(refreshMarket, {
    enabled: on && mode === 'market',
    intervalMs: MOVERS_POLL_MS,
    key: 'market',
  });

  useEffect(() => () => radioRef.current?.stop(), []);

  const start = useCallback(
    async (requestedMode) => {
      const nextMode = typeof requestedMode === 'string' ? requestedMode : mode;
      const label = nextMode === 'wallet' ? 'your wallet' : 'the Solana market';
      setModeState(nextMode);
      if (radioRef.current) return announce(`Radio now follows ${label}.`);
      if (nextMode === 'wallet' && walletMints.length === 0) return announce(NOTHING_TO_FOLLOW);
      const context = await engine.context();
      if (!context) return announce('Sound is not available in this browser.');
      radioRef.current = createRadio(context);
      radioRef.current.setVolume(volume);
      setOn(true);
      announce(`Market Radio on, following ${label}.`);
    },
    [mode, walletMints.length, engine, volume, announce],
  );

  const stop = useCallback(() => {
    if (!radioRef.current) return announce('Market Radio is already off.');
    radioRef.current.stop();
    radioRef.current = null;
    setOn(false);
    setMood(null);
    announce('Market Radio off.');
  }, [announce]);

  const toggle = useCallback(() => (on ? stop() : start()), [on, start, stop]);

  const setMode = useCallback(
    (next) => {
      setModeState(next);
      if (on)
        announce(`Radio now follows ${next === 'wallet' ? 'your wallet' : 'the Solana market'}.`);
    },
    [on, announce],
  );

  const setVolume = useCallback((next) => {
    setVolumeState(next);
    radioRef.current?.setVolume(next);
  }, []);

  return { on, mode, volume, mood, toggle, start, stop, setMode, setVolume };
}
