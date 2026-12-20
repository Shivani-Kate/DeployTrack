import { Router } from 'express';
import {
  getIncidents,
  createIncident,
  getIncidentById,
  updateIncident,
  addIncidentUpdate,
  deleteIncident,
} from '../controllers/incidentController.js';
import {
  incidentIdValidator,
  listIncidentsValidator,
  createIncidentValidator,
  updateIncidentValidator,
  addIncidentUpdateValidator,
} from '../validators/incidentValidators.js';
import validate from '../middleware/validate.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(listIncidentsValidator, validate, getIncidents)
  .post(createIncidentValidator, validate, createIncident);

router
  .route('/:id')
  .get(incidentIdValidator, validate, getIncidentById)
  .patch(updateIncidentValidator, validate, updateIncident)
  .delete(restrictTo('admin'), incidentIdValidator, validate, deleteIncident);

router.post(
  '/:id/updates',
  addIncidentUpdateValidator,
  validate,
  addIncidentUpdate
);

export default router;
