import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema(
  {
    complaintRef: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reporterName: String,
    reporterRole: String,
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
    },
    propertyTitle: String,
    category: {
      type: String,
      enum: ['Maintenance', 'Security', 'Food & Mess', 'Billing & Deposit', 'Noise & Rules', 'Other'],
      default: 'Maintenance',
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['Open', 'In Progress', 'Resolved'],
      default: 'Open',
    },
    adminNote: String,
  },
  { timestamps: true }
);

const Complaint = mongoose.model('Complaint', complaintSchema);
export default Complaint;
