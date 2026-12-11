import Complaint from '../models/Complaint.js';
import Property from '../models/Property.js';

// @desc    Submit a complaint or feedback ticket (Authenticated user)
// @route   POST /api/complaints
export const createComplaint = async (req, res) => {
  try {
    const { propertyId, category, subject, description } = req.body;
    if (!subject?.trim() || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Subject and description are required.',
      });
    }

    let propertyDoc = null;
    if (propertyId) {
      propertyDoc = String(propertyId).match(/^[0-9a-fA-F]{24}$/)
        ? await Property.findById(propertyId)
        : await Property.findOne({ id: propertyId });
    }

    const complaint = await Complaint.create({
      complaintRef: `CMP-${Math.floor(100000 + Math.random() * 900000)}`,
      userId: req.user._id,
      reporterName: req.user.name,
      reporterRole: req.user.role,
      propertyId: propertyDoc?._id,
      propertyTitle: propertyDoc?.title || 'General Platform Feedback',
      category: category || 'Maintenance',
      subject: subject.trim(),
      description: description.trim(),
      status: 'Open',
    });

    res.status(201).json({
      success: true,
      complaint,
      message: 'Complaint/feedback ticket logged successfully.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get current user's submitted complaints
// @route   GET /api/complaints/my-complaints
export const getMyComplaints = async (req, res) => {
  try {
    const list = await Complaint.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(list);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get complaints for Admin or Owner properties
// @route   GET /api/complaints
export const getAllComplaints = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const list = await Complaint.find().sort({ createdAt: -1 });
      return res.status(200).json(list);
    }

    if (req.user.role === 'owner') {
      const owned = await Property.find({ 'owner.userId': req.user._id }).select('_id');
      const ids = owned.map((p) => p._id);
      const list = await Complaint.find({ propertyId: { $in: ids } }).sort({ createdAt: -1 });
      return res.status(200).json(list);
    }

    return res.status(403).json({ success: false, message: 'Forbidden.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update complaint resolution status (Admin or Owner)
// @route   PATCH /api/complaints/:id/status
export const updateComplaintStatus = async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    if (!['Open', 'In Progress', 'Resolved'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid complaint status.' });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    complaint.status = status;
    if (adminNote !== undefined) complaint.adminNote = adminNote;
    await complaint.save();

    res.status(200).json({ success: true, complaint });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
