import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

// @desc    Place a new daily-essentials / tiffin / pre-cut order from cart or items
// @route   POST /api/orders
export const createOrder = async (req, res) => {
  try {
    const { deliveryAddress, deliverySlot, paymentMethod, items: bodyItems } = req.body;

    if (!deliveryAddress?.line1 || !deliveryAddress?.city) {
      return res.status(400).json({
        success: false,
        message: 'Delivery street address and city are required.',
      });
    }

    const cart = await Cart.findOne({ userId: req.user._id });
    const sourceItems = cart?.items?.length > 0 ? cart.items : bodyItems || [];

    if (sourceItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty. Add products before checking out.',
      });
    }

    // Revalidate prices & attach vendor IDs server-side
    const verifiedItems = [];
    let subtotal = 0;

    for (const rawItem of sourceItems) {
      const product = await Product.findById(rawItem.productId);
      if (!product) {
        return res.status(400).json({
          success: false,
          message: `Product '${rawItem.name || rawItem.productId}' is no longer available.`,
        });
      }

      const pack = product.packSizes?.find((p) => p.label === rawItem.packLabel);
      const unitPrice = pack ? pack.price : product.price;
      const quantity = Math.max(1, Number(rawItem.quantity) || 1);
      const lineTotal = unitPrice * quantity;
      subtotal += lineTotal;

      verifiedItems.push({
        productId: product._id,
        name: product.name,
        image: product.image,
        category: product.category,
        packLabel: rawItem.packLabel || product.unit,
        unitPrice,
        quantity,
        lineTotal,
        customNote: rawItem.customNote || '',
        deliveryFrequency: rawItem.deliveryFrequency || 'once',
        vendorId: product.vendor?.userId,
      });
    }

    const deliveryFee = subtotal >= 399 ? 0 : 25;
    const totalAmount = subtotal + deliveryFee;
    const orderReference = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;

    const order = await Order.create({
      orderReference,
      userId: req.user._id,
      customerName: req.user.name,
      customerPhone: deliveryAddress.phone || req.user.phone || '+91 98765 43210',
      items: verifiedItems,
      deliveryAddress,
      deliverySlot: deliverySlot || 'Morning (7:00 AM - 9:00 AM)',
      paymentMethod: paymentMethod || 'Cash on Delivery',
      subtotal,
      deliveryFee,
      totalAmount,
      status: 'Placed',
    });

    // Clear cart after successful order creation
    if (cart) {
      cart.items = [];
      await cart.save();
    }

    res.status(201).json({
      success: true,
      order,
      message: 'Order placed successfully!',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get current user's order history
// @route   GET /api/orders/my-orders
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(orders);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all orders scoped to Vendor or Admin
// @route   GET /api/orders
export const getOrders = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const orders = await Order.find().sort({ createdAt: -1 });
      return res.status(200).json(orders);
    }

    if (req.user.role === 'vendor') {
      const orders = await Order.find({ 'items.vendorId': req.user._id }).sort({ createdAt: -1 });
      return res.status(200).json(orders);
    }

    return res.status(403).json({
      success: false,
      message: 'Forbidden: Only vendors and administrators can list incoming platform orders.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update order status (Vendor for their items, Admin any, Student cancel if Placed)
// @route   PATCH /api/orders/:id/status
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['Placed', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid order status.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (req.user.role === 'student') {
      if (order.userId.toString() !== req.user._id.toString() || status !== 'Cancelled') {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Students can only cancel their own orders.',
        });
      }
      if (['Out for Delivery', 'Delivered'].includes(order.status)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot cancel an order that is already out for delivery or delivered.',
        });
      }
    } else if (req.user.role === 'vendor') {
      const hasVendorItem = order.items.some(
        (i) => i.vendorId && i.vendorId.toString() === req.user._id.toString()
      );
      if (!hasVendorItem) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: This order does not contain your products.',
        });
      }
    }

    order.status = status;
    await order.save();

    res.status(200).json({ success: true, order, message: `Order updated to ${status}.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
