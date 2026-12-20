import { body, param, query } from 'express-validator';

const ENVIRONMENTS = ['development', 'staging', 'production'];
const STATUSES = ['in_progress', 'success', 'failed', 'rolled_back'];

export const deploymentIdValidator = [
  param('id').isMongoId().withMessage('Invalid deployment ID'),
];

export const listDeploymentsValidator = [
  query('service').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid service ID filter'),
  query('environment')
    .optional({ values: 'falsy' })
    .isIn(ENVIRONMENTS)
    .withMessage('Invalid environment filter'),
  query('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage('Invalid status filter'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
];

export const createDeploymentValidator = [
  body('service').notEmpty().withMessage('Service is required').isMongoId().withMessage('Invalid service ID'),
  body('environment')
    .notEmpty()
    .withMessage('Environment is required')
    .isIn(ENVIRONMENTS)
    .withMessage('Environment must be development, staging, or production'),
  body('version')
    .trim()
    .notEmpty()
    .withMessage('Version is required')
    .isLength({ max: 60 })
    .withMessage('Version cannot exceed 60 characters'),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage('Status must be in_progress, success, failed, or rolled_back'),
  body('notes')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
  body('deployedAt').optional().isISO8601().withMessage('deployedAt must be a valid ISO date'),
];

export const updateDeploymentStatusValidator = [
  param('id').isMongoId().withMessage('Invalid deployment ID'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(STATUSES)
    .withMessage('Status must be in_progress, success, failed, or rolled_back'),
  body('notes')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
];
