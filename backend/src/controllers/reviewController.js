import Review from '../models/Review.js';
import Property from '../models/Property.js';
import Booking from '../models/Booking.js';

const cleanDisplayName = (name) =>
  (name || '')
    .replace(/\s*\((Student|Owner)\s*Demo\)/gi, '')
    .replace(/\bDemo\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim() || 'StaySphere Resident';

// Recalculates average rating and reviewCount on the target Property document
export const recalculatePropertyRating = async (propertyObjectId) => {
  const stats = await Review.aggregate([
    { $match: { propertyId: propertyObjectId, userId: { $exists: true, $ne: null } } },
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
  } else {
    await Property.findByIdAndUpdate(propertyObjectId, {
      rating: 0,
      reviewCount: 0,
    });
  }
};

// @desc    Get genuine user-submitted reviews for a property (Public)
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

    const reviews = await Review.find({
      propertyId: prop._id,
      userId: { $exists: true, $ne: null },
      isDemo: { $ne: true },
    })
      .populate('userId', 'name avatar')
      .sort({ reviewDate: -1 });

    // Only mark a review as verified stay if the user actually has a Confirmed booking for this property
    const userIds = reviews.map((r) => r.userId?._id || r.userId).filter(Boolean);
    const confirmedBookings = userIds.length
      ? await Booking.find({
          propertyId: prop._id,
          userId: { $in: userIds },
          status: 'Confirmed',
        }).select('userId')
      : [];
    const verifiedUserIds = new Set(confirmedBookings.map((b) => String(b.userId)));

    const formattedReviews = reviews.map((rev) => {
      const uid = rev.userId?._id || rev.userId;
      return {
        _id: rev._id,
        propertyId: rev.propertyId,
        userId: uid,
        userName: cleanDisplayName(rev.userId?.name || rev.userName),
        userAvatar: rev.userId?.avatar || rev.userAvatar || '',
        rating: rev.rating,
        title: rev.title,
        description: rev.description,
        reviewDate: rev.reviewDate || rev.createdAt,
        createdAt: rev.createdAt,
        isVerifiedStay: verifiedUserIds.has(String(uid)),
      };
    });

    const avgRating =
      formattedReviews.length > 0
        ? Number(
            (
              formattedReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
              formattedReviews.length
            ).toFixed(1)
          )
        : 0;

    res.status(200).json({
      success: true,
      rating: avgRating,
      reviewCount: formattedReviews.length,
      reviews: formattedReviews,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Submit a review for a property (Authenticated registered users)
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

    const hasConfirmedBooking = await Booking.exists({
      propertyId: prop._id,
      userId: req.user._id,
      status: 'Confirmed',
    });

    const displayName = cleanDisplayName(req.user.name);

    const reviewDoc = await Review.create({
      propertyId: prop._id,
      userId: req.user._id,
      userName: displayName,
      userAvatar: req.user.avatar || '',
      rating: numericRating,
      title: title.trim(),
      description: description.trim(),
      reviewDate: new Date(),
    });

    await recalculatePropertyRating(prop._id);
    const updatedProp = await Property.findById(prop._id).select('rating reviewCount');

    res.status(201).json({
      success: true,
      review: {
        ...reviewDoc.toObject(),
        isVerifiedStay: Boolean(hasConfirmedBooking),
      },
      propertyStats: updatedProp,
      message: 'Thank you! Your review has been published.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
