import Product from '../models/Product.js';

const findProductByIdOrSlug = async (idOrSlug) => {
  if (!idOrSlug) return null;
  if (String(idOrSlug).match(/^[0-9a-fA-F]{24}$/)) {
    const byObjId = await Product.findById(idOrSlug);
    if (byObjId) return byObjId;
  }
  return await Product.findOne({ id: idOrSlug });
};

// @desc    List products with category, pre-cut, dietary, mealType, city, and search filters (Public)
// @route   GET /api/products
export const getProducts = async (req, res) => {
  try {
    const { category, dietaryType, mealType, isPreCut, city, q, availableOnly } = req.query;
    const filter = {
      name: { $exists: true, $ne: '' },
      image: { $exists: true, $ne: '' },
    };

    if (category && category !== 'all' && category !== 'All') {
      if (category === 'pre-cut') {
        filter.category = { $in: ['pre-cut-fruits', 'pre-cut-vegetables'] };
      } else if (category === 'daily-essentials') {
        filter.category = {
          $in: ['dairy', 'fruits', 'vegetables', 'groceries', 'toiletries', 'stationery', 'household'],
        };
      } else {
        filter.category = category;
      }
    }

    if (isPreCut === 'true') filter.isPreCut = true;
    if (dietaryType && dietaryType !== 'All') filter.dietaryType = dietaryType;
    if (mealType && mealType !== 'All') filter.mealTypes = mealType;
    if (city && city !== 'All Cities' && city !== 'All') {
      filter.city = { $in: [city, 'All Cities'] };
    }
    if (availableOnly === 'true') filter.isAvailable = true;

    if (q && q.trim()) {
      const term = q.trim();
      filter.$or = [
        { name: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
        { subCategory: { $regex: term, $options: 'i' } },
      ];
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.status(200).json(products);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get single product details (Public)
// @route   GET /api/products/:id
export const getProductById = async (req, res) => {
  try {
    const product = await findProductByIdOrSlug(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    res.status(200).json(product);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get products owned by the authenticated vendor (or all for admin)
// @route   GET /api/products/vendor/my-products
export const getVendorProducts = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { 'vendor.userId': req.user._id };
    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.status(200).json(products);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Create a product or tiffin listing (Vendor or Admin)
// @route   POST /api/products
export const createProduct = async (req, res) => {
  try {
    const body = { ...req.body };
    const category = body.category;
    const isPreCut = category === 'pre-cut-fruits' || category === 'pre-cut-vegetables' || !!body.isPreCut;

    const created = await Product.create({
      ...body,
      id: body.id || `prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      isPreCut,
      vendor: {
        userId: req.user._id,
        businessName: req.user.businessName || req.user.name,
        city: body.city || req.user.serviceCity || 'All Cities',
        phone: req.user.phone,
      },
    });

    res.status(201).json({ success: true, product: created });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @desc    Update product (Vendor owner or Admin)
// @route   PUT /api/products/:id
export const updateProduct = async (req, res) => {
  try {
    const product = await findProductByIdOrSlug(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    if (
      req.user.role !== 'admin' &&
      product.vendor?.userId &&
      product.vendor.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only update your own products.',
      });
    }

    const updateData = { ...req.body };
    delete updateData.vendor;

    const updated = await Product.findByIdAndUpdate(product._id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, product: updated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @desc    Delete product (Vendor owner or Admin)
// @route   DELETE /api/products/:id
export const deleteProduct = async (req, res) => {
  try {
    const product = await findProductByIdOrSlug(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    if (
      req.user.role !== 'admin' &&
      product.vendor?.userId &&
      product.vendor.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot delete another vendor\'s product.',
      });
    }

    await Product.findByIdAndDelete(product._id);
    res.status(200).json({ success: true, message: 'Product removed successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
