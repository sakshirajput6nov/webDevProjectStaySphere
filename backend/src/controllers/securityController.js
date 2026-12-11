import Visit from '../models/Visit.js';
import Property from '../models/Property.js';
import SecurityIncident from '../models/SecurityIncident.js';

const EMERGENCY_CONTACTS = [
  { role: 'StaySphere 24x7 Security Control Room', phone: '+91 1800-572-8290', availability: '24/7' },
  { role: 'Campus Police / Emergency Dial', phone: '112', availability: '24/7' },
  { role: 'Ambulance & Medical Response', phone: '108', availability: '24/7' },
  { role: 'Fire & Rescue Helpline', phone: '101', availability: '24/7' },
  { role: 'Operations Head (Vikram Malhotra)', phone: '+91 91234 56789', availability: '8:00 AM - 10:00 PM' },
];

// Helper to resolve properties assigned to current security guard (or all top properties for demo/admin)
const getScopedPropertyIds = async (user) => {
  if (user.role === 'security' && user.assignedProperties?.length > 0) {
    return user.assignedProperties;
  }
  const all = await Property.find().limit(8).select('_id');
  return all.map((p) => p._id);
};

// @desc    Get Security Dashboard overview: stats, assigned properties, visitor gate queue, incidents
// @route   GET /api/security/overview
export const getSecurityOverview = async (req, res) => {
  try {
    const scopedIds = await getScopedPropertyIds(req.user);

    const [assignedProperties, visitors, incidents] = await Promise.all([
      Property.find({ _id: { $in: scopedIds } }).select('id title propertyType genderPreference address images owner'),
      Visit.find({ propertyId: { $in: scopedIds } }).sort({ createdAt: -1 }),
      SecurityIncident.find().sort({ createdAt: -1 }),
    ]);

    const todayStr = new Date().toISOString().split('T')[0];
    const totalVisitorsToday = visitors.filter((v) => v.visitDate === todayStr || v.gateStatus === 'Checked In').length;
    const expectedVisitors = visitors.filter((v) => v.gateStatus === 'Expected' && v.status !== 'Cancelled').length;
    const visitorsInside = visitors.filter((v) => v.gateStatus === 'Checked In').length;
    const completedVisits = visitors.filter((v) => v.gateStatus === 'Checked Out' || v.status === 'Completed').length;
    const pendingVerification = visitors.filter((v) => v.verificationStatus === 'Pending' && v.status !== 'Cancelled').length;

    res.status(200).json({
      success: true,
      stats: {
        totalVisitorsToday: totalVisitorsToday || visitors.length,
        expectedVisitors,
        visitorsInside,
        completedVisits,
        pendingVerification,
        openIncidents: incidents.filter((i) => i.status !== 'Resolved').length,
      },
      assignedProperties,
      visitors,
      incidents,
      emergencyContacts: EMERGENCY_CONTACTS,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Security personnel verify visitor ID, check in, check out, or reject entry
// @route   PATCH /api/security/visitors/:visitId
export const handleVisitorGateAction = async (req, res) => {
  try {
    const { action, securityNote, idProofType } = req.body;
    const visit = await Visit.findById(req.params.visitId);
    if (!visit) {
      return res.status(404).json({ success: false, message: 'Visitor record not found.' });
    }

    if (action === 'verify') {
      visit.verificationStatus = 'Verified';
    } else if (action === 'reject') {
      visit.verificationStatus = 'Rejected';
      visit.gateStatus = 'Cancelled';
      visit.status = 'Cancelled';
    } else if (action === 'checkin') {
      visit.verificationStatus = 'Verified';
      visit.gateStatus = 'Checked In';
      visit.checkInTime = new Date();
    } else if (action === 'checkout') {
      visit.gateStatus = 'Checked Out';
      visit.status = 'Completed';
      visit.checkOutTime = new Date();
    } else {
      return res.status(400).json({ success: false, message: 'Invalid gate action.' });
    }

    visit.verifiedBy = req.user._id;
    if (securityNote !== undefined) visit.securityNote = securityNote;
    if (idProofType !== undefined) visit.idProofType = idProofType;
    await visit.save();

    res.status(200).json({
      success: true,
      visit,
      message: `Visitor record updated (${action}).`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Report a security incident (Security Personnel or Admin)
// @route   POST /api/security/incidents
export const createSecurityIncident = async (req, res) => {
  try {
    const { propertyId, severity, title, description, locationGate } = req.body;
    if (!title?.trim() || !description?.trim()) {
      return res.status(400).json({ success: false, message: 'Title and description are required.' });
    }

    let propDoc = null;
    if (propertyId) {
      propDoc = String(propertyId).match(/^[0-9a-fA-F]{24}$/)
        ? await Property.findById(propertyId)
        : await Property.findOne({ id: propertyId });
    }

    const incident = await SecurityIncident.create({
      incidentRef: `INC-${Math.floor(100000 + Math.random() * 900000)}`,
      propertyId: propDoc?._id,
      propertyTitle: propDoc?.title || 'Assigned Gate Perimeter',
      reportedBy: req.user._id,
      reporterName: req.user.name,
      severity: severity || 'Medium',
      title: title.trim(),
      description: description.trim(),
      locationGate: locationGate?.trim() || 'Main Entry Gate',
      status: 'Open',
    });

    res.status(201).json({
      success: true,
      incident,
      message: 'Security incident logged.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update incident status / action taken (Security or Admin)
// @route   PATCH /api/security/incidents/:id
export const updateSecurityIncident = async (req, res) => {
  try {
    const { status, actionTaken } = req.body;
    if (!['Open', 'Investigating', 'Resolved'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid incident status.' });
    }

    const incident = await SecurityIncident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found.' });
    }

    incident.status = status;
    if (actionTaken !== undefined) incident.actionTaken = actionTaken;
    await incident.save();

    res.status(200).json({ success: true, incident });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
