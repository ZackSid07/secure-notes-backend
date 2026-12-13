const jwt = require('jsonwebtoken');

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw createHttpError(401, 'Authorization header missing or malformed');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw createHttpError(401, 'Authorization header missing or malformed');
  }

  if (!process.env.JWT_SECRET) {
    throw createHttpError(500, 'JWT_SECRET is not configured');
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  if (!decoded || !decoded.id || !decoded.role) {
    throw createHttpError(401, 'Invalid or expired token');
  }

  req.user = { id: decoded.id, role: decoded.role };
  next();
};

module.exports = { authenticate };
