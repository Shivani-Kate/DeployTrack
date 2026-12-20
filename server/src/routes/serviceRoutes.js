import { Router } from 'express';
import {
  getServices,
  createService,
  getServiceById,
  updateService,
  deleteService,
} from '../controllers/serviceController.js';
import {
  serviceIdValidator,
  listServicesValidator,
  createServiceValidator,
  updateServiceValidator,
} from '../validators/serviceValidators.js';
import validate from '../middleware/validate.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(listServicesValidator, validate, getServices)
  .post(createServiceValidator, validate, createService);

router
  .route('/:id')
  .get(serviceIdValidator, validate, getServiceById)
  .put(updateServiceValidator, validate, updateService)
  .delete(restrictTo('admin'), serviceIdValidator, validate, deleteService);

export default router;
