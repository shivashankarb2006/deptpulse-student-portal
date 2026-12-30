const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const {
  hashToken,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  getJwtConfig
} = require('../utils/tokenUtils');

const issueTokenPair = async (user) => {
  const accessToken = generateAccessToken(user);
  const { token: refreshToken, expiresAt } = generateRefreshToken(user);
  const refreshHash = hashToken(refreshToken);
  const { accessExpiresIn } = getJwtConfig();

  await RefreshToken.create({
    user: user._id,
    tokenHash: refreshHash,
    expiresAt
  });

  return {
    accessToken,
    refreshToken,
    refreshHash,
    tokenType: 'Bearer',
    expiresIn: accessExpiresIn
  };
};

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  // Always assign default role 'user' to prevent privilege escalation via request body.
  const user = await User.create({
    name,
    email,
    password,
    role: 'user'
  });

  const tokens = await issueTokenPair(user);

  return res.status(201).json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenType: tokens.tokenType,
      expiresIn: tokens.expiresIn
    }
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const tokens = await issueTokenPair(user);

  return res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenType: tokens.tokenType,
      expiresIn: tokens.expiresIn
    }
  });
});

// POST /api/auth/refresh
const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Refresh token has expired. Please log in again.', 401);
    }
    throw new AppError('Invalid refresh token.', 401);
  }

  if (decoded.type !== 'refresh' || !decoded.sub) {
    throw new AppError('Invalid refresh token type.', 401);
  }

  const incomingHash = hashToken(refreshToken);
  const storedToken = await RefreshToken.findOne({ tokenHash: incomingHash });

  if (!storedToken) {
    throw new AppError('Refresh token is invalid or unrecognized.', 401);
  }

  // Reuse detection: if an already-revoked token is presented, revoke all tokens for this user.
  if (storedToken.revokedAt) {
    await RefreshToken.updateMany(
      { user: storedToken.user, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    throw new AppError('Refresh token has been revoked. Please log in again.', 401);
  }

  if (storedToken.expiresAt <= new Date()) {
    storedToken.revokedAt = new Date();
    await storedToken.save();
    throw new AppError('Refresh token has expired. Please log in again.', 401);
  }

  const user = await User.findById(storedToken.user).select('-password');
  if (!user) {
    storedToken.revokedAt = new Date();
    await storedToken.save();
    throw new AppError('User associated with this token no longer exists.', 401);
  }

  const nextTokens = await issueTokenPair(user);

  storedToken.revokedAt = new Date();
  storedToken.replacedByTokenHash = nextTokens.refreshHash;
  await storedToken.save();

  return res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      accessToken: nextTokens.accessToken,
      refreshToken: nextTokens.refreshToken,
      tokenType: nextTokens.tokenType,
      expiresIn: nextTokens.expiresIn
    }
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const incomingHash = hashToken(refreshToken);

  await RefreshToken.updateOne(
    { tokenHash: incomingHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  return res.status(200).json({
    success: true,
    data: { message: 'Logged out successfully' }
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    data: req.user
  });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  getMe
};
