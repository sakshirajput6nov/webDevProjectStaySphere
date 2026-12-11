import Visit from '../models/Visit.js';
import Property from '../models/Property.js';

// @desc    Schedule a physical in-person property visit
// @route   POST /api/visits
export const createVisit = async (req, res) => {
  try {
    const { propertyId, propertyTitle, propertyAddress, visitDate, timeSlot, visitorName, visitorPhone, notes } =
      req.body;

    if (!propertyId || !visitDate || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'Please provide property ID, visit date, and preferred time slot.',
      });
    }

    const visit = await Visit.create({
      propertyId,
      propertyTitle: propertyTitle || 'Verified Student Stay',
      propertyAddress,
      userId: req.user._id,
      visitorName: visitorName?.trim() || req.user.name,
      visitorPhone: visitorPhone?.trim() || req.user.phone || '+91 98765 43210',
      visitDate,
      timeSlot,
      notes: notes?.trim(),
      status: 'Confirmed',
    });

    res.status(201).json({
      success: true,
      visit,
      message: 'Physical visit scheduled successfully!',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get visits for the currently logged-in student
// @route   GET /api/visits/my-visits
export const getMyVisits = async (req, res) => {
  try {
    const visits = await Visit.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(visits);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get visits with role-based scoping (Owner gets only their property visits, Admin gets all)
// @route   GET /api/visits
export const getAllVisits = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const visits = await Visit.find().sort({ createdAt: -1 });
      return res.status(200).json(visits);
    }

    if (req.user.role === 'owner') {
      const ownedProperties = await Property.find({ 'owner.userId': req.user._id }).select('_id');
      const ownedPropertyIds = ownedProperties.map((p) => p._id);

      const visits = await Visit.find({
        propertyId: { $in: ownedPropertyIds },
      }).sort({ createdAt: -1 });

      return res.status(200).json(visits);
    }

    return res.status(403).json({
      success: false,
      message: 'Forbidden: Students cannot access platform visit schedules.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Cancel a visit appointment
// @route   DELETE /api/visits/:id
export const cancelVisit = async (req, res) => {
  try {
    const visit = await Visit.findById(req.params.id);
    if (!visit) {
      return res.status(404).json({ success: false, message: 'Visit not found' });
    }

    if (req.user.role === 'student') {
      if (visit.userId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot cancel another student\'s visit appointment.',
        });
      }
    } else if (req.user.role === 'owner') {
      const property = await Property.findById(visit.propertyId);
      if (
        !property ||
        (property.owner?.userId && property.owner.userId.toString() !== req.user._id.toString())
      ) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot cancel visits for another owner\'s property.',
        });
      }
    }

    visit.status = 'Cancelled';
    await visit.save();

    res.status(200).json({ success: true, message: 'Visit cancelled successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update visit status (Confirmed / Completed / Cancelled) by Owner or Admin
// @route   PATCH /api/visits/:id/status
export const updateVisitStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Confirmed', 'Completed', 'Cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid visit status.' });
    }

    const visit = await Visit.findById(req.params.id);
    if (!visit) {
      return res.status(404).json({ success: false, message: 'Visit not found' });
    }

    if (req.user.role === 'owner') {
      const property = await Property.findById(visit.propertyId);
      if (
        !property ||
        (property.owner?.userId && property.owner.userId.toString() !== req.user._id.toString())
      ) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot update visits for another owner\'s property.',
        });
      }
    }

    visit.status = status;
    await visit.save();

    res.status(200).json({
      success: true,
      visit,
      message: `Visit marked as ${status}.`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
