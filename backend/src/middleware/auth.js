const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const { ApiError } = require('./errorHandler');

function signToken(user) {
  return jwt.sign(
    { sub: String(user.id), email: user.email, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

async function resolveUserFromHeader(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    const userId = Number(payload.sub);
    const user = await User.findOne({ id: userId });
    if (!user || user.status !== 'active') return null;
    return user;
  } catch (_) {
    return null;
  }
}

async function requireAuth(req, _res, next) {
  try {
    const user = await resolveUserFromHeader(req);
    if (!user) {
      return next(new ApiError(401, 'Not authenticated or invalid token'));
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function optionalAuth(req, _res, next) {
  try {
    req.user = await resolveUserFromHeader(req);
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Not authenticated'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, `Access denied. Required role: ${roles.join(' or ')}`));
    }
    return next();
  };
}

module.exports = { signToken, requireAuth, optionalAuth, requireRoles };
