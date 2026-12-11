import mongoose from 'mongoose';

const securityIncidentSchema = new mongoose.Schema(
  {
    incidentRef: {
      type: String,
      required: true,
      unique: true,
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
    },
    propertyTitle: {
      type: String,
      default: 'Main Campus Gate',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reporterName: String,
    severity: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    locationGate: {
      type: String,
      default: 'Main Entry Gate',
    },
    status: {
      type: String,
      enum: ['Open', 'Investigating', 'Resolved'],
      default: 'Open',
    },
    actionTaken: String,
  },
  { timestamps: true }
);

const SecurityIncident = mongoose.model('SecurityIncident', securityIncidentSchema);
export default SecurityIncident;
