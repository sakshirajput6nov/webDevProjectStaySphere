import express from 'express';
import {
  getProperties,
  getPropertyById,
  getMyProperties,
  createProperty,
  updateProperty,
  verifyProperty,
  updateBedOccupancy,
  deleteProperty,
} from '../controllers/propertyController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/', getProperties);
router.get('/my-properties', protect, authorize('owner', 'admin'), getMyProperties);
router.get('/:id', getPropertyById);

// Owner / Admin protected routes with ownership checks
router.post('/', protect, authorize('owner', 'admin'), createProperty);
router.put('/:id', protect, authorize('owner', 'admin'), updateProperty);
router.patch('/:id/verify', protect, authorize('admin'), verifyProperty);
router.patch('/:id/rooms/:roomId/beds/:bedId', protect, authorize('owner', 'admin'), updateBedOccupancy);
router.delete('/:id', protect, authorize('owner', 'admin'), deleteProperty);

export default router;
