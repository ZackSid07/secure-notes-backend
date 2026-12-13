const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    throw createHttpError(401, 'Authentication required');
  }

  if (!roles.includes(req.user.role)) {
    throw createHttpError(403, 'Forbidden: insufficient permissions');
  }

  next();
};

module.exports = { authorize };
