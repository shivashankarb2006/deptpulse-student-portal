const dotenv = require('dotenv');

dotenv.config();

const parseAllowedOrigins = (value) => {
  if (!value || typeof value !== 'string') {
    return process.env.NODE_ENV === 'production' ? [] : ['http://localhost:5173'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

const getAllowedOrigins = () => parseAllowedOrigins(process.env.CLIENT_URL);

const env = {
  port: Number.parseInt(process.env.PORT, 10) || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  get allowedOrigins() {
    return getAllowedOrigins();
  }
};

const validateEnv = ({ requireMongo = true } = {}) => {
  const missing = [];
  const mongoUri = process.env.MONGODB_URI || '';
  const jwtSecret = process.env.JWT_SECRET || '';
  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || '';

  if (requireMongo && !mongoUri) {
    missing.push('MONGODB_URI');
  }
  if (!jwtSecret) {
    missing.push('JWT_SECRET');
  }
  if (!jwtRefreshSecret) {
    missing.push('JWT_REFRESH_SECRET');
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  }

  if (jwtSecret.length < 32 || jwtRefreshSecret.length < 32) {
    throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must each be at least 32 characters long');
  }

  if (jwtSecret === jwtRefreshSecret) {
    throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be different values');
  }
};

module.exports = { env, getAllowedOrigins, parseAllowedOrigins, validateEnv };
