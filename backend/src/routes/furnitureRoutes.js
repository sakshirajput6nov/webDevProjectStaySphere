import express from 'express';
import {
  getFurnitureListings,
  getMyFurnitureListings,
  getMyFurnitureInquiries,
  getFurnitureById,
  createFurnitureListing,
  updateFurnitureListing,
  deleteFurnitureListing,
  inquireFurniture,
  toggleSaveFurniture,
  getSavedFurniture,
} from '../controllers/furnitureController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getFurnitureListings);
router.get('/my-listings', protect, getMyFurnitureListings);
router.get('/my-inquiries', protect, getMyFurnitureInquiries);
router.get('/saved/list', protect, getSavedFurniture);
router.get('/:id', getFurnitureById);

router.post('/', protect, createFurnitureListing);
router.put('/:id', protect, updateFurnitureListing);
router.delete('/:id', protect, deleteFurnitureListing);
router.post('/:id/inquire', protect, inquireFurniture);
router.post('/:id/save', protect, toggleSaveFurniture);

export default router;
