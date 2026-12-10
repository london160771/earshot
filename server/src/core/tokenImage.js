export const TOKEN_IMAGE_HOSTS = Object.freeze([
  'coin-images.coingecko.com',
  'assets.coingecko.com',
]);

export function safeImageUrl(value) {
  if (typeof value !== 'string') return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || !TOKEN_IMAGE_HOSTS.includes(url.hostname)) return null;
  if (/missing/i.test(url.pathname)) return null;
  return url.toString();
}
