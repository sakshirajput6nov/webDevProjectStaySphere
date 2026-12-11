import express from 'express';
import {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  getAddresses,
  addAddress,
  deleteAddress,
  getSavedProperties,
  toggleSaveProperty,
  getAllUsers,
  updateUserRole,
} from '../controllers/authController.js';
import { protect, authorize } from '../middleware/auth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Apply rate limiting specifically to public auth endpoints
const authLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many authentication attempts. Please try again after 15 minutes.',
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);
router.get('/addresses', protect, getAddresses);
router.post('/addresses', protect, addAddress);
router.delete('/addresses/:addressId', protect, deleteAddress);
router.get('/saved-properties', protect, getSavedProperties);
router.post('/saved-properties/:propertyId', protect, toggleSaveProperty);
router.get('/users', protect, authorize('admin'), getAllUsers);
router.patch('/users/:id/role', protect, authorize('admin'), updateUserRole);

export default router;
