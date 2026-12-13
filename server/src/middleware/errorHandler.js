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

const UNREADABLE_REQUEST = Object.freeze({
  message: 'That request could not be read.',
  nextAction: 'Try again.',
});

function isClientBodyError(err) {
  return typeof err?.type === 'string' && err.type.startsWith('entity.') && err.status < 500;
}

function knownError(err) {
  if (err instanceof EarshotError) return err;
  if (isClientBodyError(err)) return new EarshotError('command_not_understood', UNREADABLE_REQUEST);
  return new EarshotError('provider_unavailable');
}

export function errorHandler(logger) {
  return (err, req, res, next) => {
    if (res.headersSent) return next(err);
    const known = knownError(err);
    if (!(err instanceof EarshotError) && !isClientBodyError(err)) {
      logger.error(`${req.method} ${routeFamily(req.path)} failed: ${err.name}`);
    }
    res.status(known.status).json(known.toEnvelope());
  };
}
