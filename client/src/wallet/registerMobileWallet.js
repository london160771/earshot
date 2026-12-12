import { detectPlatform } from './mobilePlatform.js';

const APP_IDENTITY = Object.freeze({ name: 'Earshot', icon: 'icon-192.png' });
const SOLANA_MAINNET = 'solana:mainnet';

export async function registerMobileWallet({ nav = navigator, win = window } = {}) {
  if (detectPlatform(nav) !== 'android' || !win.isSecureContext) return false;
  const mwa = await import('@solana-mobile/wallet-standard-mobile');
  mwa.registerMwa({
    appIdentity: { ...APP_IDENTITY, uri: win.location.origin },
    authorizationCache: mwa.createDefaultAuthorizationCache(),
    chains: [SOLANA_MAINNET],
    chainSelector: mwa.createDefaultChainSelector(),
    onWalletNotFound: mwa.createDefaultWalletNotFoundHandler(),
  });
  return true;
}
