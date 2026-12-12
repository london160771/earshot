import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles.css';
import { startThemeSync } from './theme/themeStore.js';
import { registerServiceWorker } from './pwa/registerServiceWorker.js';
import { registerMobileWallet } from './wallet/registerMobileWallet.js';

startThemeSync();
registerServiceWorker();
registerMobileWallet().catch(() => null);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
