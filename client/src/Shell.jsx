import { useCallback, useEffect, useRef, useState } from 'react';
import { Banner } from './components/Banner.jsx';
import { Footer } from './components/Footer.jsx';
import { HelpPanel } from './components/HelpPanel.jsx';
import { LastSaid } from './components/LastSaid.jsx';
import { NavBar } from './components/NavBar.jsx';
import { SkipLink } from './components/SkipLink.jsx';
import { shortcutHelpText } from './core/shortcuts.js';
import { isTryMode, matchRoute } from './routing/routes.js';
import { useAnnouncer } from './speech/announcerContext.js';
import { useShortcuts } from './useShortcuts.js';

export function Shell({ path, navigate, mode, setMode }) {
  const { announce, stop } = useAnnouncer();
  const [helpOpen, setHelpOpen] = useState(false);
  const returnFocusRef = useRef(null);
  const firstRenderRef = useRef(true);
  const route = matchRoute(path);
  const { Screen } = route;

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

  const onShortcut = useCallback(
    (shortcut) => {
      if (shortcut.action === 'help.toggle') return helpOpen ? closeHelp() : openHelp();
      if (shortcut.action === 'control.stop') {
        stop();
        if (helpOpen) closeHelp();
        return;
      }
      announce(`${shortcut.label} is not built yet.`);
    },
    [announce, stop, helpOpen, openHelp, closeHelp],
  );

  useShortcuts(onShortcut);

  return (
    <div className="app">
      <SkipLink />
      <header className="site-header">
        <Banner tryMode={isTryMode(path)} />
        <p className="brand">
          <span className="brand-name">Earshot</span>
          <span className="brand-tagline">Hear the market.</span>
        </p>
        <NavBar path={path} navigate={navigate} />
      </header>
      <main id="main" tabIndex={-1}>
        {helpOpen && <HelpPanel onClose={closeHelp} />}
        <Screen mode={mode} setMode={setMode} />
        <LastSaid />
      </main>
      <Footer />
    </div>
  );
}
