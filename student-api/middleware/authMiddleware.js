const User = require('../models/User');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../utils/tokenUtils');

const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please provide a Bearer token.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Access token has expired. Please refresh your session.', 401);
    }
    throw new AppError('Invalid access token.', 401);
  }

  if (decoded.type !== 'access' || !decoded.sub) {
    throw new AppError('Invalid access token type.', 401);
  }

  const user = await User.findById(decoded.sub).select('-password');
  if (!user) {
    throw new AppError('User associated with this token no longer exists.', 401);
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role
  };

  next();
});

const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(new AppError('Forbidden: insufficient permissions for this resource.', 403));
  }
  return next();
};

module.exports = { protect, authorizeRoles };
