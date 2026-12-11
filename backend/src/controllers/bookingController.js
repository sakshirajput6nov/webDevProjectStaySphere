import Booking from '../models/Booking.js';
import Property from '../models/Property.js';

// Helper to keep Property room/bed occupancy synchronized with booking lifecycle
const syncBedOccupancy = async (propertyId, roomId, bedId, isOccupied, tenant = null) => {
  try {
    await Property.updateOne(
      { _id: propertyId, 'rooms.roomId': roomId, 'rooms.beds.bedId': bedId },
      {
        $set: {
          'rooms.$[room].beds.$[bed].isOccupied': isOccupied,
          'rooms.$[room].beds.$[bed].tenant': isOccupied ? tenant : null,
        },
      },
      {
        arrayFilters: [{ 'room.roomId': roomId }, { 'bed.bedId': bedId }],
      }
    );
  } catch (err) {
    console.warn('Property bed state sync note:', err.message);
  }
};

// @desc    Create new bed booking request with server-side price validation & overlap prevention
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

    // Look up canonical property so pricing and identity are verified on backend
    let propertyDoc = null;
    if (String(propertyId).match(/^[0-9a-fA-F]{24}$/)) {
      propertyDoc = await Property.findById(propertyId);
    }
    if (!propertyDoc) {
      propertyDoc = await Property.findOne({ id: propertyId });
    }
    const resolvedPropertyId = propertyDoc?._id || propertyId;

    // Strict overlapping date prevention across Pending & Confirmed bookings
    const overlappingBooking = await Booking.findOne({
      propertyId: resolvedPropertyId,
      bedId,
      status: { $in: ['Pending', 'Confirmed'] },
      startDate: { $lte: end },
      endDate: { $gte: start },
    });

    if (overlappingBooking) {
      return res.status(409).json({
        success: false,
        message: `This bed (${bedNumber || bedId}) is already reserved between ${overlappingBooking.startDate.toLocaleDateString()} and ${overlappingBooking.endDate.toLocaleDateString()}. Please select an available bed.`,
      });
    }

    // Server-side rent & deposit validation when matching room/property is available
    const matchedRoom = propertyDoc?.rooms?.find((r) => r.roomId === roomId);
    const verifiedMonthlyRent = matchedRoom?.rentPerBed || propertyDoc?.pricing?.startingPrice || Number(monthlyRent) || 8500;
    const verifiedDeposit = propertyDoc?.pricing?.securityDeposit ?? (Number(securityDeposit) || verifiedMonthlyRent);
    const verifiedMaint = propertyDoc?.pricing?.maintenanceFee ?? (Number(maintenanceFee) || 1000);
    const safeMonths = Math.max(1, Number(durationMonths) || 6);
    const computedTotal = Number(totalPaid) && propertyDoc == null
      ? Number(totalPaid)
      : verifiedMonthlyRent + verifiedDeposit + verifiedMaint;

    const bookingReference = `STAY-${Math.floor(100000 + Math.random() * 900000)}`;

    const booking = await Booking.create({
      propertyId: resolvedPropertyId,
      propertyTitle: propertyDoc?.title || propertyTitle || 'Verified Student Stay',
      propertyAddress: propertyDoc
        ? `${propertyDoc.address?.street}, ${propertyDoc.address?.city}`
        : propertyAddress,
      roomId: matchedRoom?.roomId || roomId,
      roomNumber: matchedRoom?.roomNumber || roomNumber || '101',
      bedId,
      bedNumber: bedNumber || 'Bed A',
      userId: req.user._id,
      studentName: req.user.name,
      studentEmail: req.user.email,
      studentPhone: req.user.phone || '+91 98765 43210',
      startDate: start,
      endDate: end,
      durationMonths: safeMonths,
      monthlyRent: verifiedMonthlyRent,
      securityDeposit: verifiedDeposit,
      maintenanceFee: verifiedMaint,
      totalPaid: computedTotal,
      emergencyContact,
      collegeOrCompany: collegeOrCompany || req.user.college,
      status: 'Pending',
      bookingReference,
    });

    await syncBedOccupancy(resolvedPropertyId, roomId, bedId, true, {
      name: req.user.name,
      college: collegeOrCompany || req.user.college || 'Student',
    });

    res.status(201).json({
      success: true,
      booking,
      message: 'Booking request submitted and bed held for owner confirmation!',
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

// @desc    Approve or Reject a booking request (Owner of property or Admin)
// @route   PATCH /api/bookings/:id/status
export const updateBookingStatus = async (req, res) => {
  try {
    const { status, ownerNote } = req.body;
    if (!['Confirmed', 'Rejected', 'Cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Confirmed, Rejected, or Cancelled.',
      });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (req.user.role === 'owner') {
      const property = await Property.findById(booking.propertyId);
      if (
        !property ||
        (property.owner?.userId && property.owner.userId.toString() !== req.user._id.toString())
      ) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot update bookings for another owner\'s property.',
        });
      }
    }

    booking.status = status;
    if (ownerNote !== undefined) booking.ownerNote = ownerNote;
    await booking.save();

    if (status === 'Confirmed') {
      await syncBedOccupancy(booking.propertyId, booking.roomId, booking.bedId, true, {
        name: booking.studentName || 'Student',
        college: booking.collegeOrCompany || 'Resident',
      });
    } else if (status === 'Rejected' || status === 'Cancelled') {
      await syncBedOccupancy(booking.propertyId, booking.roomId, booking.bedId, false, null);
    }

    res.status(200).json({
      success: true,
      booking,
      message: `Booking ${status.toLowerCase()} successfully.`,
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
    await syncBedOccupancy(booking.propertyId, booking.roomId, booking.bedId, false, null);

    res.status(200).json({ success: true, message: 'Booking cancelled successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
