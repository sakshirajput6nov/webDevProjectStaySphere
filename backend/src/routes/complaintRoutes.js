import express from 'express';
import {
  createComplaint,
  getMyComplaints,
  getAllComplaints,
  updateComplaintStatus,
} from '../controllers/complaintController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, createComplaint);
router.get('/my-complaints', protect, getMyComplaints);
router.get('/', protect, authorize('admin', 'owner'), getAllComplaints);
router.patch('/:id/status', protect, authorize('admin', 'owner'), updateComplaintStatus);

export default router;
