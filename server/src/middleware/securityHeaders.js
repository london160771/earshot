const PRIVATE_PATH = /^\/v1\/(me|auth)(\/|$)/;

export function securityHeaders(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'no-referrer');
  if (PRIVATE_PATH.test(req.path)) res.set('Cache-Control', 'no-store');
  next();
}
