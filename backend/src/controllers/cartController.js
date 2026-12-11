import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

const buildCartSummary = (cart) => {
  const items = cart?.items || [];
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  return { items, itemCount, subtotal };
};

// @desc    Get authenticated user's cart
// @route   GET /api/cart
export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    res.status(200).json({ success: true, ...buildCartSummary(cart) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Add or increment item in cart using canonical Product price
// @route   POST /api/cart/items
export const addToCart = async (req, res) => {
  try {
    const { productId, packLabel, quantity = 1, customNote = '', deliveryFrequency = 'once' } = req.body;
    if (!productId) {
      return res.status(400).json({ success: false, message: 'Product ID is required.' });
    }

    const product = String(productId).match(/^[0-9a-fA-F]{24}$/)
      ? await Product.findById(productId)
      : await Product.findOne({ id: productId });

    if (!product || !product.isAvailable) {
      return res.status(404).json({ success: false, message: 'Product is currently unavailable.' });
    }

    // Resolve price server-side from packSizes or base price
    const matchedPack = product.packSizes?.find((p) => p.label === packLabel);
    const resolvedPackLabel = matchedPack ? matchedPack.label : product.packSizes?.[0]?.label || product.unit;
    const unitPrice = matchedPack ? matchedPack.price : product.price;
    const safeQty = Math.max(1, Math.min(20, Number(quantity) || 1));

    let cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      cart = await Cart.create({ userId: req.user._id, items: [] });
    }

    const existing = cart.items.find(
      (i) =>
        i.productId.toString() === product._id.toString() &&
        i.packLabel === resolvedPackLabel &&
        i.customNote === customNote &&
        i.deliveryFrequency === deliveryFrequency
    );

    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + safeQty);
    } else {
      cart.items.push({
        productId: product._id,
        name: product.name,
        image: product.image,
        category: product.category,
        packLabel: resolvedPackLabel,
        unitPrice,
        quantity: safeQty,
        customNote,
        deliveryFrequency,
      });
    }

    await cart.save();
    res.status(200).json({ success: true, ...buildCartSummary(cart) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update cart item quantity
// @route   PATCH /api/cart/items/:itemId
export const updateCartItem = async (req, res) => {
  try {
    const { quantity } = req.body;
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found.' });

    const item = cart.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ success: false, message: 'Cart item not found.' });

    const safeQty = Number(quantity);
    if (isNaN(safeQty) || safeQty <= 0) {
      cart.items = cart.items.filter((i) => i._id.toString() !== req.params.itemId);
    } else {
      item.quantity = Math.min(20, safeQty);
    }

    await cart.save();
    res.status(200).json({ success: true, ...buildCartSummary(cart) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Remove cart item
// @route   DELETE /api/cart/items/:itemId
export const removeCartItem = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) return res.status(200).json({ success: true, items: [], itemCount: 0, subtotal: 0 });

    cart.items = cart.items.filter((i) => i._id.toString() !== req.params.itemId);
    await cart.save();
    res.status(200).json({ success: true, ...buildCartSummary(cart) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Clear cart
// @route   DELETE /api/cart
export const clearCart = async (req, res) => {
  try {
    await Cart.findOneAndUpdate({ userId: req.user._id }, { $set: { items: [] } });
    res.status(200).json({ success: true, items: [], itemCount: 0, subtotal: 0 });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
