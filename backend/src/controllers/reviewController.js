import Review from '../models/Review.js';
import Property from '../models/Property.js';

// Recalculates average rating and reviewCount on the target Property document
export const recalculatePropertyRating = async (propertyObjectId) => {
  const stats = await Review.aggregate([
    { $match: { propertyId: propertyObjectId } },
    {
      $group: {
        _id: '$propertyId',
        avgRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Property.findByIdAndUpdate(propertyObjectId, {
      rating: Number(stats[0].avgRating.toFixed(1)),
      reviewCount: stats[0].totalReviews,
    });
  }
};

// @desc    Get all reviews for a property (Public)
// @route   GET /api/reviews/property/:propertyId
export const getPropertyReviews = async (req, res) => {
  try {
    const { propertyId } = req.params;
    const prop = String(propertyId).match(/^[0-9a-fA-F]{24}$/)
      ? await Property.findById(propertyId)
      : await Property.findOne({ id: propertyId });

    if (!prop) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }

    const reviews = await Review.find({ propertyId: prop._id }).sort({ reviewDate: -1 });
    res.status(200).json({
      success: true,
      rating: prop.rating,
      reviewCount: reviews.length,
      reviews,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Submit a review for a property (Authenticated users)
// @route   POST /api/reviews
export const createReview = async (req, res) => {
  try {
    const { propertyId, rating, title, description } = req.body;
    const numericRating = Number(rating);

    if (!propertyId || !title?.trim() || !description?.trim() || isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Property, rating (1-5), title, and description are required.',
      });
    }

    const prop = String(propertyId).match(/^[0-9a-fA-F]{24}$/)
      ? await Property.findById(propertyId)
      : await Property.findOne({ id: propertyId });

    if (!prop) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }

    const review = await Review.create({
      propertyId: prop._id,
      userId: req.user._id,
      userName: req.user.name,
      userAvatar: req.user.avatar || '/images/avatars/avatar-1.jpg',
      rating: numericRating,
      title: title.trim(),
      description: description.trim(),
      reviewDate: new Date(),
      isDemo: false,
    });

    await recalculatePropertyRating(prop._id);
    const updatedProp = await Property.findById(prop._id).select('rating reviewCount');

    res.status(201).json({
      success: true,
      review,
      propertyStats: updatedProp,
      message: 'Thank you! Your review has been published.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
