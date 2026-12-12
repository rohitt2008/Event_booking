const { AppError } = require('../errors');

/** Fallback for any request that did not match a route. */
function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Converts thrown errors into JSON responses. Known domain errors keep their
 * status and message; anything unexpected becomes a generic 500 so internal
 * details never leak to clients.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  if (process.env.NODE_ENV !== 'test') {
    console.error(err);
  }
  return res.status(500).json({ error: 'Something went wrong on our side' });
}

module.exports = { notFoundHandler, errorHandler };
