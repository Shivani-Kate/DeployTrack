import { Router } from 'express';
import {
  getDeployments,
  createDeployment,
  getDeploymentById,
  updateDeploymentStatus,
  deleteDeployment,
} from '../controllers/deploymentController.js';
import {
  deploymentIdValidator,
  listDeploymentsValidator,
  createDeploymentValidator,
  updateDeploymentStatusValidator,
} from '../validators/deploymentValidators.js';
import validate from '../middleware/validate.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(listDeploymentsValidator, validate, getDeployments)
  .post(createDeploymentValidator, validate, createDeployment);

router.get('/:id', deploymentIdValidator, validate, getDeploymentById);
router.patch(
  '/:id/status',
  updateDeploymentStatusValidator,
  validate,
  updateDeploymentStatus
);
router.delete(
  '/:id',
  restrictTo('admin'),
  deploymentIdValidator,
  validate,
  deleteDeployment
);

export default router;
