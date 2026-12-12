import { useCallback, useEffect, useMemo, useState } from 'react';
import { earshotApi } from '../api/earshotApi.js';
import { playIdentity } from '../audio/alertSounds.js';
import { createAudioEngine } from '../audio/audioEngine.js';
import { DEMO_TARGET } from '../config.js';
import { walletRadioTokens } from '../core/radio/walletTokens.js';
import { tokenName } from '../core/summary/speakable.js';
import { useAlerts } from './useAlerts.js';
import { useAsk } from './useAsk.js';
import { useBrief } from './useBrief.js';
import { useChartListening } from './useChartListening.js';
import { useRadio } from './useRadio.js';
import { useRwa } from './useRwa.js';
import { useSession } from './useSession.js';
import { useTrade } from './trade/useTrade.js';
import { useNewPoolRadar } from './useNewPoolRadar.js';
import { useOrders } from './useOrders.js';
import { useThreshold } from './useThreshold.js';
import { useWalletListening } from './useWalletListening.js';
import { useWatchlist } from './useWatchlist.js';

const NO_HOLDINGS = [];

export function useAppState({ announce, mode, setMode, setRate, tryMode }) {
  const [tryTarget, setTryTarget] = useState(DEMO_TARGET);
  const [thresholdPct, setThreshold] = useThreshold();
  const [engine] = useState(() => createAudioEngine());

  const onProfile = useCallback(
    (profile) => {
      setMode(profile.speechMode);
      setThreshold(profile.alertThresholdPct);
      setRate(profile.voiceRate);
    },
    [setMode, setThreshold, setRate],
  );
  const auth = useSession({ announce, onProfile });
  const listening = useWalletListening({ announce });
  const holdings = listening.wallet?.holdings ?? NO_HOLDINGS;
  const chart = useChartListening({ announce, engine, holdings });
  const watchlist = useWatchlist({ session: auth.session, announce });
  const alerts = useAlerts({
    items: watchlist.items,
    thresholdPct,
    engine,
    announce,
    nameOf: tokenName,
  });
  const radioTokens = useMemo(
    () => walletRadioTokens(watchlist.items, holdings),
    [watchlist.items, holdings],
  );
  const radio = useRadio({ engine, announce, walletTokens: radioTokens });
  const newPools = useNewPoolRadar({ announce });
  const rwa = useRwa({ announce });
  const trade = useTrade({
    announce,
    target: tryMode ? tryTarget : (auth.session?.wallet ?? null),
    readOnly: tryMode,
    auth,
  });
  const orders = useOrders({ announce, auth, readOnly: tryMode });

  const { clear: clearListening, hear, hearToken: hearTokenAt } = listening;
  const { abandon: abandonTrade } = trade;
  useEffect(() => {
    clearListening();
    abandonTrade();
  }, [tryMode, auth.session, clearListening, abandonTrade]);

  const saveProfile = useCallback(
    (settings) => {
      if (auth.session) earshotApi.putProfile(settings).catch(() => null);
    },
    [auth.session],
  );

  const changeMode = useCallback(
    (next) => {
      setMode(next);
      saveProfile({ speechMode: next });
    },
    [setMode, saveProfile],
  );

  const changeThreshold = useCallback(
    (next) => {
      setThreshold(next);
      saveProfile({ alertThresholdPct: next });
    },
    [setThreshold, saveProfile],
  );

  const previewSound = useCallback(
    async (soundId) => {
      const context = await engine.context();
      if (context) playIdentity(context, soundId);
    },
    [engine],
  );

  const currentTarget = tryMode ? tryTarget : (auth.session?.wallet ?? auth.connectedAddress);
  const brief = useBrief({
    announce,
    target: currentTarget,
    signedIn: Boolean(auth.session) && !tryMode,
    watchItems: watchlist.items,
  });
  const ask = useAsk({
    announce,
    target: currentTarget,
    signedIn: Boolean(auth.session) && !tryMode,
    tryMode,
  });
  const hearCurrent = useCallback(() => hear(currentTarget), [hear, currentTarget]);
  const hearToken = useCallback(
    (query) => hearTokenAt(currentTarget, query),
    [hearTokenAt, currentTarget],
  );

  return useMemo(
    () => ({
      auth,
      listening,
      chart,
      watchlist,
      alerts,
      radio,
      newPools,
      rwa,
      trade,
      orders,
      brief,
      ask,
      hearCurrent,
      hearToken,
      saveProfile,
      tryTarget,
      setTryTarget,
      announce,
      mode,
      changeMode,
      thresholdPct,
      changeThreshold,
      previewSound,
    }),
    [
      auth,
      listening,
      chart,
      watchlist,
      alerts,
      radio,
      newPools,
      rwa,
      trade,
      orders,
      brief,
      ask,
      hearCurrent,
      hearToken,
      saveProfile,
      tryTarget,
      announce,
      mode,
      changeMode,
      thresholdPct,
      changeThreshold,
      previewSound,
    ],
  );
}
