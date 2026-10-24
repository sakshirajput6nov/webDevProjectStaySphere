import Property from '../models/Property.js';

// @desc    Get all properties with filtering, searching, and sorting (Public)
// @route   GET /api/properties
export const getProperties = async (req, res) => {
  try {
    const { city, gender, propertyType, maxPrice, sharing, hasTour, q, sort } = req.query;

    const filter = {};

    // Search keyword
    if (q && q.trim()) {
      const term = q.trim();
      filter.$or = [
        { title: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
        { 'address.landmark': { $regex: term, $options: 'i' } },
        { 'address.city': { $regex: term, $options: 'i' } },
        { 'address.street': { $regex: term, $options: 'i' } },
      ];
    }

    // City filter
    if (city && city !== 'All Cities' && city !== 'All') {
      filter['address.city'] = { $regex: new RegExp(`^${city.trim()}$`, 'i') };
    }

    // Gender filter
    if (gender && gender !== 'All') {
      filter.genderPreference = { $regex: new RegExp(`^${gender.trim()}$`, 'i') };
    }

    // Property Type
    if (propertyType && propertyType !== 'All') {
      filter.propertyType = propertyType.trim();
    }

    // Max Price
    if (maxPrice && !isNaN(Number(maxPrice))) {
      filter['pricing.startingPrice'] = { $lte: Number(maxPrice) };
    }

    // Sharing type
    if (sharing && sharing !== 'All') {
      filter['rooms.sharingType'] = { $regex: new RegExp(`^${sharing.trim()}$`, 'i') };
    }

    // 360 Virtual Tour
    if (hasTour === 'true') {
      filter['virtualTour.panoramaUrl'] = { $exists: true, $ne: null };
    }

    let query = Property.find(filter);

    // Sorting
    if (sort === 'price_asc') {
      query = query.sort({ 'pricing.startingPrice': 1 });
    } else if (sort === 'price_desc') {
      query = query.sort({ 'pricing.startingPrice': -1 });
    } else if (sort === 'rating') {
      query = query.sort({ rating: -1 });
    } else {
      query = query.sort({ createdAt: -1 });
    }

    const properties = await query.exec();
    res.status(200).json(properties);
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Error fetching properties.',
    });
  }
};

// @desc    Get single property by ID (Public)
// @route   GET /api/properties/:id
export const getPropertyById = async (req, res) => {
  try {
    let property;
    if (req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      property = await Property.findById(req.params.id);
    }
    if (!property) {
      property = await Property.findOne({ id: req.params.id });
    }

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    res.status(200).json(property);
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Error fetching property details.',
    });
  }
};

// @desc    Get properties owned by the current logged-in owner
// @route   GET /api/properties/my-properties
export const getMyProperties = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { 'owner.userId': req.user._id };
    const properties = await Property.find(filter).sort({ createdAt: -1 });
    res.status(200).json(properties);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Create new property listing (Owner or Admin)
// @route   POST /api/properties
export const createProperty = async (req, res) => {
  try {
    const propertyData = { ...req.body };

    // Enforce owner info from verified token
    propertyData.owner = {
      userId: req.user._id,
      name: req.user.name,
      phone: req.user.phone || '+91 91234 56789',
      email: req.user.email,
      verified: req.user.role === 'admin' ? true : req.user.isVerified ?? true,
    };

    if (!propertyData.id) {
      propertyData.id = `prop-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    }

    const createdProperty = await Property.create(propertyData);

    res.status(201).json({
      success: true,
      property: createdProperty,
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message || 'Failed to create property.',
    });
  }
};

// @desc    Update property information (Owner or Admin)
// @route   PUT /api/properties/:id
export const updateProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    // Ownership check: Owners can only edit their own properties
    if (
      req.user.role !== 'admin' &&
      property.owner?.userId &&
      property.owner.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot modify another owner\'s property.',
      });
    }

    // Prevent updating owner userId
    const updateData = { ...req.body };
    delete updateData.owner?.userId;

    const updated = await Property.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      property: updated,
      message: 'Property updated successfully.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update bed occupancy status (Owner or Admin)
// @route   PATCH /api/properties/:id/rooms/:roomId/beds/:bedId
export const updateBedOccupancy = async (req, res) => {
  try {
    const { id, roomId, bedId } = req.params;
    const { isOccupied, tenant } = req.body;

    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    // Ownership check: Verify caller owns this property
    if (
      req.user.role !== 'admin' &&
      property.owner?.userId &&
      property.owner.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot modify another owner\'s inventory.',
      });
    }

    const room = property.rooms.find((r) => r.roomId === roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const bed = room.beds.find((b) => b.bedId === bedId);
    if (!bed) {
      return res.status(404).json({ success: false, message: 'Bed not found' });
    }

    bed.isOccupied = isOccupied !== undefined ? isOccupied : !bed.isOccupied;
    if (tenant !== undefined) bed.tenant = tenant;

    await property.save();

    res.status(200).json({
      success: true,
      bed,
      message: `Bed ${bed.bedNumber} occupancy updated to ${bed.isOccupied ? 'Occupied' : 'Vacant'}.`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete / Delist a property (Owner or Admin)
// @route   DELETE /api/properties/:id
export const deleteProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    // Ownership check: Owners can only delist their own property
    if (
      req.user.role !== 'admin' &&
      property.owner?.userId &&
      property.owner.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot delist another owner\'s property.',
      });
    }

    await Property.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Property delisted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
