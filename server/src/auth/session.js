import { createHmac, randomBytes } from 'node:crypto';

export const SESSION_COOKIE = 'earshot_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const TOKEN_BYTES = 32;

export function createSessionToken() {
  return randomBytes(TOKEN_BYTES).toString('base64url');
}

export function hashSessionToken(token, secret) {
  return createHmac('sha256', secret).update(token).digest('hex');
}

export function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name)
      return decodeURIComponent(part.slice(index + 1).trim());
  }
  return null;
}

export function sessionCookieOptions(clientOrigin) {
  const crossSite = clientOrigin.startsWith('https://');
  return {
    httpOnly: true,
    secure: crossSite,
    sameSite: crossSite ? 'none' : 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  };
}
