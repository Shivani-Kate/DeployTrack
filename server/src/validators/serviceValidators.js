import { body, param, query } from 'express-validator';

export const serviceIdValidator = [
  param('id').isMongoId().withMessage('Invalid service ID'),
];

export const listServicesValidator = [
  query('q').optional().isString().withMessage('Search query must be a string').trim(),
];

export const createServiceValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Service name is required')
    .isLength({ max: 100 })
    .withMessage('Service name cannot exceed 100 characters'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('repoUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Repository URL must be a valid http or https URL'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
];

export const updateServiceValidator = [
  param('id').isMongoId().withMessage('Invalid service ID'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Service name cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Service name cannot exceed 100 characters'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('repoUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Repository URL must be a valid http or https URL'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
];
