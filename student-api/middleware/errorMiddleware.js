const AppError = require('../utils/appError');

const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

const errorHandler = (err, _req, res, _next) => {
  const isProduction = process.env.NODE_ENV === 'production';

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || undefined;

  // Invalid JSON body from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON in request body';
  }

  // Request body exceeds configured limit
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload exceeds allowed size limit';
  }

  // CORS origin rejection
  if (err.message === 'CORS_ORIGIN_DENIED') {
    statusCode = 403;
    message = 'Origin is not allowed by CORS policy';
  }

  // MongoDB duplicate-key error (E11000)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = err.keyPattern ? Object.keys(err.keyPattern) : [];
    const field = duplicateFields[0] || 'record';
    message = `A record with this ${field} already exists`;
  }

  // Mongoose invalid ObjectId cast error
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'} format`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message
    }));
    message = errors[0]?.message || 'Validation failed';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
  }

  // Hide unexpected internal error details in production.
  if (statusCode === 500 && isProduction) {
    message = 'Internal server error';
  }

  const payload = {
    success: false,
    message
  };

  if (errors && errors.length > 0) {
    payload.errors = errors;
  }

  if (!isProduction && statusCode >= 500 && err.stack) {
    payload.stack = err.stack;
  }

  if (statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  return res.status(statusCode).json(payload);
};

module.exports = {
  notFoundHandler,
  errorHandler
};
