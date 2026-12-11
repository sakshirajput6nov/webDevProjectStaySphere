import express from 'express';
import {
  createOrder,
  getMyOrders,
  getOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, createOrder);
router.get('/my-orders', protect, getMyOrders);
router.get('/', protect, authorize('vendor', 'admin'), getOrders);
router.patch('/:id/status', protect, updateOrderStatus);

export default router;
