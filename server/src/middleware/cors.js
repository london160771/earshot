const ALLOWED_METHODS = 'GET,POST,PUT,DELETE,OPTIONS';
const ALLOWED_HEADERS = 'Content-Type';
const NO_CONTENT = 204;

export function corsFor(clientOrigin) {
  return (req, res, next) => {
    if (req.headers.origin === clientOrigin) {
      res.set('Access-Control-Allow-Origin', clientOrigin);
      res.set('Access-Control-Allow-Credentials', 'true');
      res.set('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.set('Access-Control-Allow-Methods', ALLOWED_METHODS);
      res.set('Access-Control-Allow-Headers', ALLOWED_HEADERS);
      return res.sendStatus(NO_CONTENT);
    }
    next();
  };
}
