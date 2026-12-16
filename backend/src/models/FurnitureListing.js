import mongoose from 'mongoose';

const inquirySchema = new mongoose.Schema(
  {
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    buyerName: String,
    buyerPhone: String,
    buyerEmail: String,
    message: { type: String, required: true },
    preferredPickupDate: String,
    status: {
      type: String,
      enum: ['Pending', 'Responded', 'Closed'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

const furnitureListingSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Furniture title is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['Bed', 'Mattress', 'Study Table', 'Chair', 'Wardrobe', 'Sofa', 'Bookshelf', 'Storage Unit', 'Other'],
      required: true,
      index: true,
    },
    listingType: {
      type: String,
      enum: ['New', 'Second-Hand', 'Rent'],
      default: 'Second-Hand',
    },
    condition: {
      type: String,
      enum: ['Brand New', 'Like New', 'Gently Used', 'Fair'],
      default: 'Gently Used',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: Number,
    rentPerMonth: Number,
    securityDeposit: Number,
    minRentalMonths: {
      type: Number,
      default: 3,
    },
    description: {
      type: String,
      required: true,
    },
    images: [{ type: String }],
    city: {
      type: String,
      required: true,
      index: true,
    },
    locality: {
      type: String,
      required: true,
    },
    dimensions: String,
    ageMonths: Number,
    pickupNote: {
      type: String,
      default: 'Buyer & seller coordinate self-pickup and direct payment.',
    },
    status: {
      type: String,
      enum: ['Available', 'Reserved', 'Sold', 'Hidden'],
      default: 'Available',
    },
    seller: {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      name: String,
      role: String,
      phone: String,
      email: String,
    },
    inquiries: [inquirySchema],
  },
  { timestamps: true }
);

const FurnitureListing = mongoose.model('FurnitureListing', furnitureListingSchema);
export default FurnitureListing;
