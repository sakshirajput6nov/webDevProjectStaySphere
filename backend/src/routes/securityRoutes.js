import express from 'express';
import {
  getSecurityOverview,
  handleVisitorGateAction,
  createSecurityIncident,
  updateSecurityIncident,
} from '../controllers/securityController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorize('security', 'admin'));
router.get('/overview', getSecurityOverview);
router.patch('/visitors/:visitId', handleVisitorGateAction);
router.post('/incidents', createSecurityIncident);
router.patch('/incidents/:id', updateSecurityIncident);

export default router;
