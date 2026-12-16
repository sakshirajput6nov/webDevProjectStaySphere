import FurnitureListing from '../models/FurnitureListing.js';
import User from '../models/User.js';

const findFurnitureByIdOrSlug = async (idOrSlug) => {
  if (!idOrSlug) return null;
  if (String(idOrSlug).match(/^[0-9a-fA-F]{24}$/)) {
    const byObjId = await FurnitureListing.findById(idOrSlug);
    if (byObjId) return byObjId;
  }
  return await FurnitureListing.findOne({ id: idOrSlug });
};

// @desc    Browse furniture listings with filters (Public)
// @route   GET /api/furniture
export const getFurnitureListings = async (req, res) => {
  try {
    const { category, listingType, condition, city, maxPrice, q, includeHidden } = req.query;
    const filter = {};

    if (includeHidden !== 'true') {
      filter.status = { $ne: 'Hidden' };
    }
    if (category && category !== 'All') filter.category = category;
    if (listingType && listingType !== 'All') filter.listingType = listingType;
    if (condition && condition !== 'All') filter.condition = condition;
    if (city && city !== 'All Cities' && city !== 'All') {
      filter.city = { $regex: new RegExp(`^${city.trim()}$`, 'i') };
    }
    if (maxPrice && !isNaN(Number(maxPrice))) {
      filter.price = { $lte: Number(maxPrice) };
    }
    if (q && q.trim()) {
      const term = q.trim();
      filter.$or = [
        { title: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
        { locality: { $regex: term, $options: 'i' } },
        { city: { $regex: term, $options: 'i' } },
      ];
    }

    const listings = await FurnitureListing.find(filter).sort({ createdAt: -1 });
    res.status(200).json(listings);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get current user's own furniture listings
// @route   GET /api/furniture/my-listings
export const getMyFurnitureListings = async (req, res) => {
  try {
    const listings = await FurnitureListing.find({ 'seller.userId': req.user._id }).sort({
      createdAt: -1,
    });
    res.status(200).json(listings);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get furniture listings the user has sent inquiries on
// @route   GET /api/furniture/my-inquiries
export const getMyFurnitureInquiries = async (req, res) => {
  try {
    const listings = await FurnitureListing.find({ 'inquiries.buyerId': req.user._id }).sort({
      updatedAt: -1,
    });
    res.status(200).json(listings);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get single furniture item details (Public)
// @route   GET /api/furniture/:id
export const getFurnitureById = async (req, res) => {
  try {
    const item = await findFurnitureByIdOrSlug(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Furniture listing not found.' });
    }
    res.status(200).json(item);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Create a furniture listing (Any logged-in user: student/owner/vendor/admin)
// @route   POST /api/furniture
export const createFurnitureListing = async (req, res) => {
  try {
    const {
      title,
      category,
      listingType,
      condition,
      price,
      originalPrice,
      rentPerMonth,
      securityDeposit,
      minRentalMonths,
      description,
      images,
      city,
      locality,
      dimensions,
      ageMonths,
      pickupNote,
    } = req.body;

    if (!title || !category || price === undefined || price === '' || !description || !city || !locality) {
      return res.status(400).json({
        success: false,
        message: 'Title, category, price, description, city, and locality are required.',
      });
    }

    const listing = await FurnitureListing.create({
      id: `furn-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: title.trim(),
      category,
      listingType: listingType || 'Second-Hand',
      condition: condition || 'Gently Used',
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      rentPerMonth: rentPerMonth ? Number(rentPerMonth) : listingType === 'Rent' ? Number(price) : undefined,
      securityDeposit: securityDeposit ? Number(securityDeposit) : undefined,
      minRentalMonths: minRentalMonths ? Number(minRentalMonths) : undefined,
      description: description.trim(),
      images:
        Array.isArray(images) && images.length > 0
          ? images
          : ['https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80'],
      city: city.trim(),
      locality: locality.trim(),
      dimensions,
      ageMonths: ageMonths ? Number(ageMonths) : undefined,
      pickupNote,
      status: 'Available',
      seller: {
        userId: req.user._id,
        name: req.user.name,
        role: req.user.role,
        phone: req.user.phone || '+91 98765 43210',
        email: req.user.email,
      },
    });

    res.status(201).json({ success: true, listing });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @desc    Update own furniture listing (Seller or Admin)
// @route   PUT /api/furniture/:id
export const updateFurnitureListing = async (req, res) => {
  try {
    const item = await findFurnitureByIdOrSlug(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Listing not found.' });
    }

    if (
      req.user.role !== 'admin' &&
      item.seller?.userId &&
      item.seller.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only edit your own furniture listings.',
      });
    }

    const updateData = { ...req.body };
    delete updateData.seller;
    delete updateData.inquiries;

    const updated = await FurnitureListing.findByIdAndUpdate(item._id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, listing: updated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @desc    Delete furniture listing (Seller or Admin)
// @route   DELETE /api/furniture/:id
export const deleteFurnitureListing = async (req, res) => {
  try {
    const item = await findFurnitureByIdOrSlug(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Listing not found.' });
    }

    if (
      req.user.role !== 'admin' &&
      item.seller?.userId &&
      item.seller.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot delete another seller\'s listing.',
      });
    }

    await FurnitureListing.findByIdAndDelete(item._id);
    res.status(200).json({ success: true, message: 'Furniture listing deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Send buyer inquiry to seller (Authenticated user)
// @route   POST /api/furniture/:id/inquire
export const inquireFurniture = async (req, res) => {
  try {
    const { message, preferredPickupDate, buyerPhone } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter a message for the seller.' });
    }

    const item = await findFurnitureByIdOrSlug(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Listing not found.' });
    }

    item.inquiries.push({
      buyerId: req.user._id,
      buyerName: req.user.name,
      buyerPhone: buyerPhone || req.user.phone || '+91 98765 43210',
      buyerEmail: req.user.email,
      message: message.trim(),
      preferredPickupDate,
      status: 'Pending',
    });

    await item.save();
    res.status(201).json({
      success: true,
      listing: item,
      message: 'Your inquiry has been sent to the seller!',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Toggle furniture favorite
// @route   POST /api/furniture/:id/save
export const toggleSaveFurniture = async (req, res) => {
  try {
    const item = await findFurnitureByIdOrSlug(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Listing not found.' });

    const user = await User.findById(req.user._id);
    if (!user.savedFurniture) user.savedFurniture = [];

    const idx = user.savedFurniture.findIndex((fid) => fid.toString() === item._id.toString());
    let isSaved = false;
    if (idx > -1) {
      user.savedFurniture.splice(idx, 1);
    } else {
      user.savedFurniture.push(item._id);
      isSaved = true;
    }

    await user.save();
    res.status(200).json({ success: true, isSaved, savedFurniture: user.savedFurniture });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get user's saved furniture listings
// @route   GET /api/furniture/saved/list
export const getSavedFurniture = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('savedFurniture');
    res.status(200).json(user?.savedFurniture || []);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
