const { verifyAccessToken } = require('./tokens');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function createRequireAuth({ verifyToken = verifyAccessToken } = {}) {
  return (req, _res, next) => {
    try {
      const [scheme, token] = String(req.get('authorization') || '').split(' ');

      if (scheme !== 'Bearer' || !token) {
        throw createHttpError(401, 'Authentication is required');
      }

      const auth = verifyToken(token);

      if (!auth) {
        throw createHttpError(401, 'Authentication is required');
      }

      req.auth = auth;
      next();
    } catch (error) {
      next(error);
    }
  };
}

function createRequireRole(role, options) {
  const requireAuth = createRequireAuth(options);

  return [
    requireAuth,
    (req, _res, next) => {
      if (req.auth.role !== role) {
        next(createHttpError(403, 'You are not allowed to access this resource'));
        return;
      }

      next();
    },
  ];
}

module.exports = {
  createRequireAuth,
  createRequireRole,
};
