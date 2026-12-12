import { isIP } from 'node:net';

const EDGE_HEADER = 'cf-connecting-ip';
const FORWARDED_CLIENT_HEADER = 'x-vercel-forwarded-for';

function firstAddress(value) {
  if (typeof value !== 'string') return null;
  const first = value.split(',')[0].trim();
  return isIP(first) ? first : null;
}

export function edgeAddress(req) {
  return firstAddress(req.headers[EDGE_HEADER]) ?? req.ip;
}

export function clientAddress(req) {
  return firstAddress(req.headers[FORWARDED_CLIENT_HEADER]) ?? edgeAddress(req);
}
