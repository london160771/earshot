import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { earshotApi } from './api/earshotApi.js';
import { AppContext } from './appContext.js';
import { createAudioEngine } from './audio/audioEngine.js';
import { Banner } from './components/Banner.jsx';
import { Footer } from './components/Footer.jsx';
import { HelpPanel } from './components/HelpPanel.jsx';
import { LastSaid } from './components/LastSaid.jsx';
import { NavBar } from './components/NavBar.jsx';
import { SkipLink } from './components/SkipLink.jsx';
import { DEMO_TARGET } from './config.js';
import { shortcutHelpText } from './core/shortcuts.js';
import { useChartListening } from './hooks/useChartListening.js';
import { useSession } from './hooks/useSession.js';
import { useWalletListening } from './hooks/useWalletListening.js';
import { isTryMode, matchRoute } from './routing/routes.js';
import { useAnnouncer } from './speech/announcerContext.js';
import { useShortcuts } from './useShortcuts.js';

const LISTEN_PATH = '/';
const NO_HOLDINGS = [];
const CHART_PROMPT = 'Chart. Type a token, choose a range, then press Play chart.';

function focusChartInput() {
  document.getElementById('chart-token')?.focus();
}

export function Shell({ path, navigate, mode, setMode }) {
  const { announce, stop } = useAnnouncer();
  const [helpOpen, setHelpOpen] = useState(false);
  const [tryTarget, setTryTarget] = useState(DEMO_TARGET);
  const returnFocusRef = useRef(null);
  const firstRenderRef = useRef(true);
  const route = matchRoute(path);
  const tryMode = isTryMode(path);
  const { Screen } = route;

  const onProfile = useCallback((profile) => setMode(profile.speechMode), [setMode]);
  const auth = useSession({ announce, onProfile });
  const listening = useWalletListening({ announce });
  const { clear: clearListening } = listening;
  const [engine] = useState(() => createAudioEngine());
  const chart = useChartListening({
    announce,
    engine,
    holdings: listening.wallet?.holdings ?? NO_HOLDINGS,
  });

  useEffect(() => {
    clearListening();
  }, [tryMode, auth.session, clearListening]);

  useEffect(() => {
    document.title = `${route.title} · Earshot`;
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    document.querySelector('main h1')?.focus();
  }, [route]);

  const changeMode = useCallback(
    (next) => {
      setMode(next);
      if (auth.session) earshotApi.putProfile({ speechMode: next }).catch(() => null);
    },
    [setMode, auth.session],
  );

  const currentTarget = tryMode ? tryTarget : (auth.session?.wallet ?? auth.connectedAddress);
  const { hear } = listening;
  const hearCurrent = useCallback(() => hear(currentTarget), [hear, currentTarget]);

  const openHelp = useCallback(() => {
    returnFocusRef.current = document.activeElement;
    setHelpOpen(true);
    announce(shortcutHelpText());
  }, [announce]);

  const closeHelp = useCallback(() => {
    setHelpOpen(false);
    const target = returnFocusRef.current;
    if (target && document.contains(target)) target.focus();
  }, []);

  const onShortcut = useCallback(
    (shortcut) => {
      switch (shortcut.action) {
        case 'help.toggle':
          return helpOpen ? closeHelp() : openHelp();
        case 'control.stop':
          stop();
          chart.stop();
          if (helpOpen) closeHelp();
          return;
        case 'wallet.read':
          if (!tryMode && path !== LISTEN_PATH) navigate(LISTEN_PATH);
          return hearCurrent();
        case 'chart.play':
          if (!tryMode && path !== LISTEN_PATH) navigate(LISTEN_PATH);
          setTimeout(focusChartInput, 0);
          return announce(CHART_PROMPT);
        case 'wallet.connect':
          return auth.session ? announce('You are already signed in.') : auth.startSignIn();
        default:
          announce(`${shortcut.label} is not built yet.`);
      }
    },
    [
      announce,
      stop,
      chart,
      helpOpen,
      openHelp,
      closeHelp,
      tryMode,
      path,
      navigate,
      hearCurrent,
      auth,
    ],
  );

  useShortcuts(onShortcut);

  const app = useMemo(
    () => ({
      auth,
      listening,
      chart,
      hearCurrent,
      tryTarget,
      setTryTarget,
      announce,
      mode,
      changeMode,
    }),
    [auth, listening, chart, hearCurrent, tryTarget, announce, mode, changeMode],
  );

  return (
    <AppContext.Provider value={app}>
      <div className="app">
        <SkipLink />
        <header className="site-header">
          <Banner tryMode={tryMode} />
          <p className="brand">
            <span className="brand-name">Earshot</span>
            <span className="brand-tagline">Hear the market.</span>
          </p>
          <NavBar path={path} navigate={navigate} />
        </header>
        <main id="main" tabIndex={-1}>
          {helpOpen && <HelpPanel onClose={closeHelp} />}
          <Screen />
          <LastSaid />
        </main>
        <Footer />
      </div>
    </AppContext.Provider>
  );
}
