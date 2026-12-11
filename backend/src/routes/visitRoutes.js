import express from 'express';
import {
  createVisit,
  getMyVisits,
  getAllVisits,
  updateVisitStatus,
  cancelVisit,
} from '../controllers/visitController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, createVisit);
router.get('/my-visits', protect, getMyVisits);
router.get('/', protect, authorize('owner', 'admin'), getAllVisits);
router.patch('/:id/status', protect, authorize('owner', 'admin'), updateVisitStatus);
router.delete('/:id', protect, cancelVisit);

export default router;
