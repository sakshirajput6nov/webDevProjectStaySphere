import express from 'express';
import {
  createSubscription,
  getMySubscriptions,
  getAllSubscriptions,
  updateSubscriptionStatus,
} from '../controllers/subscriptionController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, createSubscription);
router.get('/my-subscriptions', protect, getMySubscriptions);
router.get('/', protect, authorize('vendor', 'admin'), getAllSubscriptions);
router.patch('/:id/status', protect, updateSubscriptionStatus);

export default router;
