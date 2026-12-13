import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppContext } from './appContext.js';
import { Banner } from './components/Banner.jsx';
import { Footer } from './components/Footer.jsx';
import { HelpPanel } from './components/HelpPanel.jsx';
import { LastSaid } from './components/LastSaid.jsx';
import { NavBar } from './components/NavBar.jsx';
import { SkipLink } from './components/SkipLink.jsx';
import { shortcutHelpText } from './core/shortcuts.js';
import { useAppState } from './hooks/useAppState.js';
import { useCommandRouter } from './hooks/useCommandRouter.js';
import { useVoiceInput } from './hooks/useVoiceInput.js';
import { isTryMode, matchRoute } from './routing/routes.js';
import { useAnnouncer } from './speech/announcerContext.js';
import { useShortcuts } from './useShortcuts.js';
import { useSidebar } from './hooks/useSidebar.js';
import { LogoMark } from './components/LogoMark.jsx';
import { ThemeSwitch } from './components/ThemeSwitch.jsx';

const LISTEN_PATH = '/';
const COMMAND_FIELD = 'command-input';
const CAR_PATH = '/car';
const TRADE_PATH = '/trade';
const MARKETS_PATH = '/markets';
const TRADE_PROMPTS = Object.freeze({
  'swap.start': 'Swap. Say or type a swap, for example: swap 1 SOL to USDC.',
  'order.create': 'Limit order. Say or type one, for example: sell my WIF if it hits 3 dollars.',
});
const PROMPTS = Object.freeze({
  'chart.play': {
    field: 'chart-token',
    text: 'Chart. Type a token, choose a range, then press Play chart.',
  },
  'watch.add': {
    field: 'watch-token',
    text: 'Watch a token. Type its name or mint address, then press Watch.',
  },
});

export function Shell({ path, navigate, mode, setMode, rate, setRate }) {
  const { announce, stop, lastSaid } = useAnnouncer();
  const [helpOpen, setHelpOpen] = useState(false);
  const returnFocusRef = useRef(null);
  const firstRenderRef = useRef(true);
  const route = matchRoute(path);
  const tryMode = isTryMode(path);
  const { Screen } = route;
  const app = useAppState({ announce, mode, setMode, setRate, tryMode });

  useEffect(() => {
    document.title = `${route.title} · Earshot`;
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    document.querySelector('main h1')?.focus();
  }, [route]);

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

  const goToListening = useCallback(() => {
    if (!tryMode && path !== LISTEN_PATH) navigate(LISTEN_PATH);
  }, [tryMode, path, navigate]);

  const goToTrading = useCallback(() => {
    if (!tryMode && path !== CAR_PATH && path !== TRADE_PATH && path !== MARKETS_PATH)
      navigate(TRADE_PATH);
  }, [tryMode, path, navigate]);

  const goToMarkets = useCallback(() => {
    if (!tryMode && path !== CAR_PATH && path !== MARKETS_PATH) navigate(MARKETS_PATH);
  }, [tryMode, path, navigate]);

  const runCommand = useCommandRouter({
    app,
    announce,
    stop,
    lastSaid,
    openHelp,
    navigate,
    goToListening,
    goToTrading,
    goToMarkets,
    rate,
    setRate,
  });
  const voice = useVoiceInput({ onHeard: runCommand, announce, stop });
  const context = useMemo(() => ({ ...app, runCommand, voice }), [app, runCommand, voice]);

  const onShortcut = useCallback(
    (shortcut) => {
      const prompt = PROMPTS[shortcut.action];
      if (prompt) {
        goToListening();
        setTimeout(() => document.getElementById(prompt.field)?.focus(), 0);
        return announce(prompt.text);
      }
      switch (shortcut.action) {
        case 'help.toggle':
          return helpOpen ? closeHelp() : openHelp();
        case 'control.stop':
          stop();
          app.chart.stop();
          app.trade.cancel();
          if (helpOpen) closeHelp();
          return;
        case 'wallet.read':
          goToListening();
          return app.hearCurrent();
        case 'radio.toggle':
          return app.radio.toggle();
        case 'car.toggle':
          return navigate(path === CAR_PATH ? LISTEN_PATH : CAR_PATH);
        case 'control.confirm':
          stop();
          app.trade.confirm();
          return;
        case 'swap.start':
        case 'order.create':
          goToTrading();
          setTimeout(() => document.getElementById(COMMAND_FIELD)?.focus(), 0);
          return announce(TRADE_PROMPTS[shortcut.action]);
        case 'order.list':
          return app.orders.hear();
        case 'brief.play':
          goToListening();
          return app.brief.play();
        case 'rwa.list':
          goToMarkets();
          return app.rwa.hearAll();
        case 'wallet.connect':
          return app.auth.session && app.auth.connectedAddress
            ? announce('You are already signed in.')
            : app.auth.startSignIn();
      }
    },
    [
      announce,
      stop,
      app,
      helpOpen,
      openHelp,
      closeHelp,
      goToListening,
      goToTrading,
      goToMarkets,
      navigate,
      path,
    ],
  );

  useShortcuts(onShortcut);
  const {
    open: menuOpen,
    toggle: toggleMenu,
    close: closeMenu,
    buttonRef,
    panelRef,
  } = useSidebar(path);
  const live = app.chart.status === 'playing' || app.radio.on || voice.listening;

  return (
    <AppContext.Provider value={context}>
      <div className="app">
        <SkipLink />
        <header className="site-header">
          <div className="brand-row">
            <p className="brand">
              <LogoMark live={live} />
              <span className="brand-name">Earshot</span>
              <span className="brand-tagline">Hear the market</span>
            </p>
            <Banner tryMode={tryMode} />
            <button
              type="button"
              className="menu-button"
              ref={buttonRef}
              aria-expanded={menuOpen}
              aria-controls="sidebar"
              onClick={toggleMenu}
            >
              <span className="menu-lines" aria-hidden="true" />
              <span className="visually-hidden">Menu</span>
            </button>
          </div>
          <div id="sidebar" className={menuOpen ? 'sidebar is-open' : 'sidebar'} ref={panelRef}>
            <NavBar path={path} navigate={navigate} />
            <div className="sidebar-footer">
              <ThemeSwitch compact />
              <p className="sidebar-hint">
                <kbd>?</kbd> Shortcuts
              </p>
            </div>
          </div>
          {menuOpen && (
            <button
              type="button"
              className="scrim"
              tabIndex={-1}
              aria-hidden="true"
              onClick={closeMenu}
            />
          )}
        </header>
        <div className="workspace">
          <main id="main" tabIndex={-1}>
            {helpOpen && <HelpPanel onClose={closeHelp} />}
            <Screen />
            <LastSaid />
          </main>
          <Footer />
        </div>
      </div>
    </AppContext.Provider>
  );
}
