const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const getJwtConfig = () => {
  const accessSecret = process.env.JWT_SECRET;
  const refreshSecret = process.env.JWT_REFRESH_SECRET;
  const accessExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
  const refreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '30d';

  if (!accessSecret || !refreshSecret) {
    throw new Error('JWT secrets are not configured in environment variables');
  }

  return { accessSecret, refreshSecret, accessExpiresIn, refreshExpiresIn };
};

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const generateAccessToken = (user) => {
  const { accessSecret, accessExpiresIn } = getJwtConfig();

  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
      type: 'access',
      jti: crypto.randomUUID()
    },
    accessSecret,
    {
      expiresIn: accessExpiresIn,
      algorithm: 'HS256'
    }
  );
};

const generateRefreshToken = (user) => {
  const { refreshSecret, refreshExpiresIn } = getJwtConfig();

  const token = jwt.sign(
    {
      sub: user._id.toString(),
      type: 'refresh',
      jti: crypto.randomUUID()
    },
    refreshSecret,
    {
      expiresIn: refreshExpiresIn,
      algorithm: 'HS256'
    }
  );

  const decoded = jwt.decode(token);
  const expiresAt = new Date(decoded.exp * 1000);

  return { token, expiresAt };
};

const verifyAccessToken = (token) => {
  const { accessSecret } = getJwtConfig();
  return jwt.verify(token, accessSecret, { algorithms: ['HS256'] });
};

const verifyRefreshToken = (token) => {
  const { refreshSecret } = getJwtConfig();
  return jwt.verify(token, refreshSecret, { algorithms: ['HS256'] });
};

module.exports = {
  hashToken,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  getJwtConfig
};
