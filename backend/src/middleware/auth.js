const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');
const { errorResponse } = require('../utils/response');

const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) return errorResponse(res, 'Not authorized. No token.', 401);

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id).select('-password -refreshTokens -otp -resetPasswordToken');
    if (!user) return errorResponse(res, 'User not found.', 401);
    if (user.isSuspended) return errorResponse(res, 'Your account has been suspended. Contact support.', 403);

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') return errorResponse(res, 'Token expired. Please login again.', 401);
    if (err.name === 'JsonWebTokenError') return errorResponse(res, 'Invalid token.', 401);
    return errorResponse(res, 'Not authorized.', 401);
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  return errorResponse(res, 'Admin access required.', 403);
};

const premiumOnly = (req, res, next) => {
  const sub = req.user.subscription;
  if (sub && sub.isActive && sub.endDate > new Date()) return next();
  return errorResponse(res, 'Premium membership required to access this feature.', 403);
};

const platinumOnly = (req, res, next) => {
  const sub = req.user.subscription;
  if (sub && sub.isActive && sub.plan === 'platinum' && sub.endDate > new Date()) return next();
  return errorResponse(res, 'Platinum membership required.', 403);
};

module.exports = { protect, adminOnly, premiumOnly, platinumOnly };
