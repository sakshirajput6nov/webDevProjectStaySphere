import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name: String,
  image: String,
  category: String,
  packLabel: { type: String, default: 'Standard' },
  unitPrice: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  customNote: { type: String, default: '' },
  deliveryFrequency: {
    type: String,
    enum: ['once', 'daily', 'alternate-days'],
    default: 'once',
  },
});

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: [cartItemSchema],
  },
  { timestamps: true }
);

const Cart = mongoose.model('Cart', cartSchema);
export default Cart;
