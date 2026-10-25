import Booking from '../models/Booking.js';
import Property from '../models/Property.js';

// @desc    Create new bed booking with strict overlap prevention
// @route   POST /api/bookings
export const createBooking = async (req, res) => {
  try {
    const {
      propertyId,
      propertyTitle,
      propertyAddress,
      roomId,
      roomNumber,
      bedId,
      bedNumber,
      startDate,
      endDate,
      durationMonths,
      monthlyRent,
      securityDeposit,
      maintenanceFee,
      totalPaid,
      emergencyContact,
      collegeOrCompany,
    } = req.body;

    if (!propertyId || !bedId || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Property, bed, and dates are required to book.',
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start >= end) {
      return res.status(400).json({
        success: false,
        message: 'Invalid move-in or move-out dates.',
      });
    }

    // Strict overlapping date prevention: (newStart <= existingEnd) AND (newEnd >= existingStart)
    const overlappingBooking = await Booking.findOne({
      propertyId,
      bedId,
      status: { $ne: 'Cancelled' },
      startDate: { $lte: end },
      endDate: { $gte: start },
    });

    if (overlappingBooking) {
      return res.status(409).json({
        success: false,
        message: `This bed (${bedNumber || bedId}) is already reserved between ${overlappingBooking.startDate.toLocaleDateString()} and ${overlappingBooking.endDate.toLocaleDateString()}. Please select an available bed.`,
      });
    }

    const bookingReference = `STAY-${Math.floor(100000 + Math.random() * 900000)}`;

    const booking = await Booking.create({
      propertyId,
      propertyTitle: propertyTitle || 'Verified Student Stay',
      propertyAddress,
      roomId,
      roomNumber: roomNumber || '101',
      bedId,
      bedNumber: bedNumber || 'Bed A',
      userId: req.user._id,
      studentName: req.user.name,
      studentEmail: req.user.email,
      studentPhone: req.user.phone || '+91 98765 43210',
      startDate: start,
      endDate: end,
      durationMonths: durationMonths || 6,
      monthlyRent,
      securityDeposit,
      maintenanceFee: maintenanceFee || 1000,
      totalPaid,
      emergencyContact,
      collegeOrCompany: collegeOrCompany || req.user.college,
      status: 'Confirmed',
      bookingReference,
    });

    // Mark bed occupied in property document
    try {
      await Property.updateOne(
        { _id: propertyId, 'rooms.roomId': roomId, 'rooms.beds.bedId': bedId },
        {
          $set: {
            'rooms.$[room].beds.$[bed].isOccupied': true,
            'rooms.$[room].beds.$[bed].tenant': {
              name: req.user.name,
              college: collegeOrCompany || req.user.college || 'Student',
            },
          },
        },
        {
          arrayFilters: [{ 'room.roomId': roomId }, { 'bed.bedId': bedId }],
        }
      );
    } catch (updateErr) {
      console.warn('Property bed state sync note:', updateErr.message);
    }

    res.status(201).json({
      success: true,
      booking,
      message: 'Bed successfully booked and locked!',
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Error processing reservation.',
    });
  }
};

// @desc    Get bookings for the currently authenticated user (Student gets only their own)
// @route   GET /api/bookings/my-bookings
export const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get platform bookings with role-based scoping (Owner gets only their property bookings, Admin gets all)
// @route   GET /api/bookings
export const getAllBookings = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const bookings = await Booking.find().sort({ createdAt: -1 });
      return res.status(200).json(bookings);
    }

    if (req.user.role === 'owner') {
      // Find properties owned by this owner
      const ownedProperties = await Property.find({ 'owner.userId': req.user._id }).select('_id');
      const ownedPropertyIds = ownedProperties.map((p) => p._id);

      const bookings = await Booking.find({
        propertyId: { $in: ownedPropertyIds },
      }).sort({ createdAt: -1 });

      return res.status(200).json(bookings);
    }

    // Students are not permitted to query all bookings
    return res.status(403).json({
      success: false,
      message: 'Forbidden: Students cannot access platform-wide booking records.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Cancel a booking (Students can cancel only their own, Owners only their property, Admins any)
// @route   DELETE /api/bookings/:id
export const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    // Role-based authorization
    if (req.user.role === 'student') {
      if (booking.userId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot cancel another student\'s booking.',
        });
      }
    } else if (req.user.role === 'owner') {
      const property = await Property.findById(booking.propertyId);
      if (
        !property ||
        (property.owner?.userId && property.owner.userId.toString() !== req.user._id.toString())
      ) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot cancel bookings for another owner\'s property.',
        });
      }
    }

    booking.status = 'Cancelled';
    await booking.save();

    // Free up bed in property
    try {
      await Property.updateOne(
        { _id: booking.propertyId, 'rooms.roomId': booking.roomId, 'rooms.beds.bedId': booking.bedId },
        {
          $set: {
            'rooms.$[room].beds.$[bed].isOccupied': false,
            'rooms.$[room].beds.$[bed].tenant': null,
          },
        },
        {
          arrayFilters: [{ 'room.roomId': booking.roomId }, { 'bed.bedId': booking.bedId }],
        }
      );
    } catch (e) {
      // ignore
    }

    res.status(200).json({ success: true, message: 'Booking cancelled successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
