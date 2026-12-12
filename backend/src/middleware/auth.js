const { UnauthorizedError, ForbiddenError } = require('../errors');

/**
 * Requires a valid "Authorization: Bearer <jwt>" header and exposes the
 * signed-in user as req.user = { id, role, name }.
 */
function authenticate(tokenService) {
  return (req, res, next) => {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedError('Authentication required');
    }
    const claims = tokenService.verify(token);
    req.user = { id: claims.sub, role: claims.role, name: claims.name };
    next();
  };
}

/** Must run after authenticate(). */
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    throw new ForbiddenError('Only admins can do this');
  }
  next();
}

module.exports = { authenticate, requireAdmin };
