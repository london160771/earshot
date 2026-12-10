import { EarshotError } from '../errors.js';

const LOGGED_PATH_SEGMENTS = 3;

function routeFamily(path) {
  return path.split('/').slice(0, LOGGED_PATH_SEGMENTS).join('/');
}

export function notFound(req, res) {
  res.status(404).json({
    code: 'not_found',
    message: 'That page does not exist.',
    retryable: false,
    nextAction: 'Check the address.',
  });
}

export function errorHandler(logger) {
  return (err, req, res, next) => {
    if (res.headersSent) return next(err);
    const known = err instanceof EarshotError ? err : new EarshotError('provider_unavailable');
    if (!(err instanceof EarshotError)) {
      logger.error(`${req.method} ${routeFamily(req.path)} failed: ${err.name}`);
    }
    res.status(known.status).json(known.toEnvelope());
  };
}
