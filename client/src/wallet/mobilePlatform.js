export const MOBILE_WALLET_ADAPTER_NAME = 'Mobile Wallet Adapter';
const ON_THIS_PHONE = 'Wallet app on this phone';

const BROWSE_LINKS = Object.freeze([
  { name: 'Phantom', base: 'https://phantom.com/ul/browse/' },
  { name: 'Solflare', base: 'https://solflare.com/ul/v1/browse/' },
  { name: 'Backpack', base: 'https://backpack.app/ul/v1/browse/' },
]);

export function detectPlatform({ userAgent = '', maxTouchPoints = 0 } = {}) {
  if (/Android/i.test(userAgent)) return 'android';
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'ios';
  if (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) return 'ios';
  return 'desktop';
}

export function isMobile(platform) {
  return platform === 'android' || platform === 'ios';
}

export function walletBrowseLinks(pageUrl, origin) {
  const target = encodeURIComponent(pageUrl);
  const ref = encodeURIComponent(origin);
  return BROWSE_LINKS.map(({ name, base }) => ({
    name,
    href: `${base}${target}?ref=${ref}`,
  }));
}

export function isMobileWalletAdapter(wallet) {
  return wallet.name === MOBILE_WALLET_ADAPTER_NAME;
}

export function walletLabel(wallet) {
  return isMobileWalletAdapter(wallet) ? ON_THIS_PHONE : wallet.name;
}
