const { body, param, query } = require('express-validator');

const ALLOWED_SORTS = [
  'marks',
  '-marks',
  'marks_asc',
  'marks_desc',
  'name',
  '-name',
  'rollNumber',
  '-rollNumber',
  'enrolledAt',
  '-enrolledAt',
  'createdAt',
  '-createdAt'
];

const PATCHABLE_FIELDS = [
  'name',
  'rollNumber',
  'email',
  'marks',
  'enrolledAt',
  'isActive',
  'department',
  'message'
];

const marksArrayValidator = (fieldOptional = true) => {
  const base = body('marks');
  const chain = fieldOptional ? base.optional() : base;
  return chain
    .isArray({ max: 50 })
    .withMessage('Marks must be an array with at most 50 subjects');
};

const markItemValidators = [
  body('marks.*.subject')
    .isString()
    .withMessage('Each mark subject must be a string')
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage('Each mark subject must be between 1 and 80 characters'),
  body('marks.*.score')
    .custom((value) => {
      if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
        return false;
      }
      return value >= 0 && value <= 100;
    })
    .withMessage('Each mark score must be a number between 0 and 100')
];

const studentIdValidator = [
  param('id').isMongoId().withMessage('Invalid student ID format')
];

const listStudentsValidator = [
  query('page')
    .optional()
    .isInt({ min: 1, max: 100000 })
    .withMessage('page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be an integer between 1 and 100')
    .toInt(),
  query('search')
    .optional()
    .isString()
    .withMessage('search must be a string')
    .trim()
    .isLength({ max: 100 })
    .withMessage('search query cannot exceed 100 characters'),
  query('sort')
    .optional()
    .isString()
    .trim()
    .isIn(ALLOWED_SORTS)
    .withMessage(`sort must be one of: ${ALLOWED_SORTS.join(', ')}`)
];

const fullStudentValidators = [
  body('name')
    .exists({ values: 'null' })
    .withMessage('Student name is required')
    .bail()
    .isString()
    .withMessage('Student name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Student name must be between 2 and 100 characters'),
  body('rollNumber')
    .exists({ values: 'null' })
    .withMessage('Roll number is required')
    .bail()
    .isString()
    .withMessage('Roll number must be a string')
    .trim()
    .isLength({ min: 2, max: 32 })
    .withMessage('Roll number must be between 2 and 32 characters'),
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
  marksArrayValidator(true),
  ...markItemValidators,
  body('enrolledAt')
    .optional()
    .isISO8601()
    .withMessage('enrolledAt must be a valid ISO 8601 date')
    .toDate(),
  body('isActive')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('isActive must be a boolean value'),
  body('department')
    .optional()
    .isString()
    .withMessage('department must be a string')
    .trim()
    .isLength({ max: 100 })
    .withMessage('department cannot exceed 100 characters'),
  body('message')
    .optional()
    .isString()
    .withMessage('message must be a string')
    .trim()
    .isLength({ max: 1000 })
    .withMessage('message cannot exceed 1000 characters')
];

const createStudentValidator = [...fullStudentValidators];

const putStudentValidator = [...studentIdValidator, ...fullStudentValidators];

const patchStudentValidator = [
  ...studentIdValidator,
  body().custom((value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Request body must be a JSON object');
    }
    const provided = PATCHABLE_FIELDS.filter((field) =>
      Object.prototype.hasOwnProperty.call(value, field)
    );
    if (provided.length === 0) {
      throw new Error(`Provide at least one updatable field: ${PATCHABLE_FIELDS.join(', ')}`);
    }
    return true;
  }),
  body('name')
    .optional()
    .isString()
    .withMessage('Student name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Student name must be between 2 and 100 characters'),
  body('rollNumber')
    .optional()
    .isString()
    .withMessage('Roll number must be a string')
    .trim()
    .isLength({ min: 2, max: 32 })
    .withMessage('Roll number must be between 2 and 32 characters'),
  body('email')
    .optional()
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .isLength({ max: 120 })
    .withMessage('Email cannot exceed 120 characters'),
  marksArrayValidator(true),
  ...markItemValidators,
  body('enrolledAt')
    .optional()
    .isISO8601()
    .withMessage('enrolledAt must be a valid ISO 8601 date')
    .toDate(),
  body('isActive')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('isActive must be a boolean value'),
  body('department')
    .optional()
    .isString()
    .withMessage('department must be a string')
    .trim()
    .isLength({ max: 100 })
    .withMessage('department cannot exceed 100 characters'),
  body('message')
    .optional()
    .isString()
    .withMessage('message must be a string')
    .trim()
    .isLength({ max: 1000 })
    .withMessage('message cannot exceed 1000 characters')
];

module.exports = {
  ALLOWED_SORTS,
  PATCHABLE_FIELDS,
  studentIdValidator,
  listStudentsValidator,
  createStudentValidator,
  putStudentValidator,
  patchStudentValidator
};
