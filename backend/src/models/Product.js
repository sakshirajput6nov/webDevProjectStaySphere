import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'tiffin',
        'dairy',
        'fruits',
        'vegetables',
        'groceries',
        'toiletries',
        'stationery',
        'household',
        'pre-cut-fruits',
        'pre-cut-vegetables',
      ],
      required: true,
      index: true,
    },
    subCategory: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    unit: {
      type: String,
      default: 'pack',
    },
    packSizes: [
      {
        label: { type: String, required: true },
        price: { type: Number, required: true },
      },
    ],
    image: {
      type: String,
      required: true,
    },
    dietaryType: {
      type: String,
      enum: ['Veg', 'Non-Veg', 'Vegan', 'NA'],
      default: 'Veg',
    },
    mealTypes: [
      {
        type: String,
        enum: ['Breakfast', 'Lunch', 'Dinner'],
      },
    ],
    subscriptionPlans: [
      {
        name: String,
        frequency: { type: String, enum: ['daily', 'weekly', 'monthly'] },
        price: Number,
        mealsPerDay: Number,
      },
    ],
    isPreCut: {
      type: Boolean,
      default: false,
      index: true,
    },
    customizable: {
      type: Boolean,
      default: false,
    },
    comboItems: [{ type: String }],
    hygieneInfo: {
      preparationMethod: String,
      packagingType: String,
      freshnessWindow: String,
      storageInstruction: String,
    },
    deliverySlots: [{ type: String }],
    city: {
      type: String,
      default: 'All Cities',
    },
    stockQuantity: {
      type: Number,
      default: 50,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    rating: {
      type: Number,
      default: 0,
    },
    vendor: {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      businessName: { type: String, trim: true },
      city: String,
      phone: String,
    },
  },
  { timestamps: true }
);

const Product = mongoose.model('Product', productSchema);
export default Product;
