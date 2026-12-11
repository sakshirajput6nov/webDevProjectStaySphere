import express from 'express';
import { getPropertyReviews, createReview } from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/property/:propertyId', getPropertyReviews);
router.post('/', protect, createReview);

export default router;
