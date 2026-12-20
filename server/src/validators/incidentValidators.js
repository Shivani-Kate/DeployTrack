import { body, param, query } from 'express-validator';

const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];
const STATUSES = ['open', 'investigating', 'resolved'];

export const incidentIdValidator = [
  param('id').isMongoId().withMessage('Invalid incident ID'),
];

export const listIncidentsValidator = [
  query('service').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid service ID filter'),
  query('severity')
    .optional({ values: 'falsy' })
    .isIn(SEVERITIES)
    .withMessage('Invalid severity filter'),
  query('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage('Invalid status filter'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
];

export const createIncidentValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('service').notEmpty().withMessage('Service is required').isMongoId().withMessage('Invalid service ID'),
  body('severity')
    .notEmpty()
    .withMessage('Severity is required')
    .isIn(SEVERITIES)
    .withMessage('Severity must be P1, P2, P3, or P4'),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage('Status must be open, investigating, or resolved'),
];

export const updateIncidentValidator = [
  param('id').isMongoId().withMessage('Invalid incident ID'),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty')
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('severity')
    .optional()
    .isIn(SEVERITIES)
    .withMessage('Severity must be P1, P2, P3, or P4'),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage('Status must be open, investigating, or resolved'),
];

export const addIncidentUpdateValidator = [
  param('id').isMongoId().withMessage('Invalid incident ID'),
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Update message is required')
    .isLength({ max: 1000 })
    .withMessage('Update message cannot exceed 1000 characters'),
];
