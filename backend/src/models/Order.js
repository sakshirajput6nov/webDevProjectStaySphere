import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name: String,
  image: String,
  category: String,
  packLabel: String,
  unitPrice: Number,
  quantity: Number,
  lineTotal: Number,
  customNote: String,
  deliveryFrequency: { type: String, default: 'once' },
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
});

const orderSchema = new mongoose.Schema(
  {
    orderReference: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    customerName: String,
    customerPhone: String,
    items: [orderItemSchema],
    deliveryAddress: {
      label: String,
      line1: { type: String, required: true },
      landmark: String,
      city: { type: String, required: true },
      pincode: String,
      phone: String,
    },
    deliverySlot: {
      type: String,
      default: 'Morning (7:00 AM - 9:00 AM)',
    },
    paymentMethod: {
      type: String,
      enum: ['Cash on Delivery', 'UPI on Delivery'],
      default: 'Cash on Delivery',
    },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 25 },
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['Placed', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'],
      default: 'Placed',
    },
  },
  { timestamps: true }
);

const Order = mongoose.model('Order', orderSchema);
export default Order;
