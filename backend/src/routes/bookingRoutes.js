import express from 'express';
import {
  createBooking,
  getMyBookings,
  getAllBookings,
  updateBookingStatus,
  cancelBooking,
} from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, createBooking);
router.get('/my-bookings', protect, getMyBookings);
router.get('/', protect, authorize('owner', 'admin'), getAllBookings);
router.patch('/:id/status', protect, authorize('owner', 'admin'), updateBookingStatus);
router.delete('/:id', protect, cancelBooking);

export default router;
