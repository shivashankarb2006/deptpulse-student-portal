const { body } = require('express-validator');

const registerValidator = [
  body('name')
    .exists({ values: 'null' })
    .withMessage('Name is required')
    .bail()
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .exists({ values: 'null' })
    .withMessage('Email is required')
    .bail()
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .isLength({ max: 120 })
    .withMessage('Email cannot exceed 120 characters'),
  body('password')
    .exists({ values: 'null' })
    .withMessage('Password is required')
    .bail()
    .isString()
    .withMessage('Password must be a string')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number')
];

const loginValidator = [
  body('email')
    .exists({ values: 'null' })
    .withMessage('Email is required')
    .bail()
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .exists({ values: 'null' })
    .withMessage('Password is required')
    .bail()
    .isString()
    .withMessage('Password must be a string')
    .notEmpty()
    .withMessage('Password cannot be empty')
];

const refreshValidator = [
  body('refreshToken')
    .exists({ values: 'null' })
    .withMessage('refreshToken is required')
    .bail()
    .isString()
    .withMessage('refreshToken must be a string')
    .trim()
    .notEmpty()
    .withMessage('refreshToken cannot be empty')
];

module.exports = {
  registerValidator,
  loginValidator,
  refreshValidator
};
