const { validationResult } = require('express-validator');

const validateRequest = (req, res, next) => {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path || err.param || 'request',
    message: err.msg
  }));

  return res.status(400).json({
    success: false,
    message: errors[0].message,
    errors
  });
};

module.exports = validateRequest;
