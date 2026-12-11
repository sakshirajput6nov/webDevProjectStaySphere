import Subscription from '../models/Subscription.js';
import Product from '../models/Product.js';

// @desc    Start a recurring tiffin or dairy/produce subscription
// @route   POST /api/subscriptions
export const createSubscription = async (req, res) => {
  try {
    const {
      productId,
      planName,
      frequency = 'monthly',
      mealTypes = ['Lunch', 'Dinner'],
      dietaryPreference = 'Veg',
      deliverySlot,
      deliveryAddress,
      startDate,
    } = req.body;

    if (!productId || !deliveryAddress?.line1 || !deliveryAddress?.city) {
      return res.status(400).json({
        success: false,
        message: 'Product, delivery address, and city are required.',
      });
    }

    const product = String(productId).match(/^[0-9a-fA-F]{24}$/)
      ? await Product.findById(productId)
      : await Product.findOne({ id: productId });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    // Validate plan & price server-side
    const matchedPlan =
      product.subscriptionPlans?.find(
        (p) => p.name === planName || p.frequency === frequency
      ) || product.subscriptionPlans?.[0];

    const resolvedPlanName = matchedPlan?.name || planName || `${frequency} Plan`;
    const resolvedPrice =
      matchedPlan?.price || (frequency === 'monthly' ? product.price * 26 : product.price);

    const subCategory =
      product.category === 'tiffin'
        ? 'tiffin'
        : product.category === 'dairy'
        ? 'dairy'
        : 'produce';

    const subscription = await Subscription.create({
      subscriptionReference: `SUB-${Math.floor(100000 + Math.random() * 900000)}`,
      userId: req.user._id,
      productId: product._id,
      vendorId: product.vendor?.userId,
      serviceName: product.name,
      category: subCategory,
      planName: resolvedPlanName,
      frequency: matchedPlan?.frequency || frequency,
      mealTypes,
      dietaryPreference,
      deliverySlot: deliverySlot || product.deliverySlots?.[0] || 'Lunch (12:30 PM - 1:30 PM)',
      deliveryAddress,
      pricePerCycle: resolvedPrice,
      startDate: startDate ? new Date(startDate) : new Date(),
      status: 'Active',
    });

    res.status(201).json({
      success: true,
      subscription,
      message: 'Subscription activated successfully!',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get current user's subscriptions
// @route   GET /api/subscriptions/my-subscriptions
export const getMySubscriptions = async (req, res) => {
  try {
    const subs = await Subscription.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(subs);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get vendor or admin subscriptions
// @route   GET /api/subscriptions
export const getAllSubscriptions = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { vendorId: req.user._id };
    const subs = await Subscription.find(filter).sort({ createdAt: -1 });
    res.status(200).json(subs);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Pause, resume, or cancel subscription
// @route   PATCH /api/subscriptions/:id/status
export const updateSubscriptionStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Paused', 'Cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid subscription status.' });
    }

    const sub = await Subscription.findById(req.params.id);
    if (!sub) {
      return res.status(404).json({ success: false, message: 'Subscription not found.' });
    }

    const isSubscriber = sub.userId.toString() === req.user._id.toString();
    const isVendorOwner = sub.vendorId && sub.vendorId.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isSubscriber && !isVendorOwner) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot modify another user\'s subscription.',
      });
    }

    sub.status = status;
    await sub.save();

    res.status(200).json({
      success: true,
      subscription: sub,
      message: `Subscription ${status.toLowerCase()} successfully.`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
