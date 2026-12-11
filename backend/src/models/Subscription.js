import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema(
  {
    subscriptionReference: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    serviceName: { type: String, required: true },
    category: {
      type: String,
      enum: ['tiffin', 'dairy', 'produce'],
      default: 'tiffin',
    },
    planName: { type: String, required: true },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      default: 'monthly',
    },
    mealTypes: [{ type: String }],
    dietaryPreference: { type: String, default: 'Veg' },
    deliverySlot: { type: String, default: 'Lunch (12:30 PM - 1:30 PM)' },
    deliveryAddress: {
      label: String,
      line1: { type: String, required: true },
      city: { type: String, required: true },
      phone: String,
    },
    pricePerCycle: { type: Number, required: true },
    startDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['Active', 'Paused', 'Cancelled'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

const Subscription = mongoose.model('Subscription', subscriptionSchema);
export default Subscription;
