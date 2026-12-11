import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: 6,
    },
    role: {
      type: String,
      enum: ['student', 'owner', 'vendor', 'security', 'admin'],
      default: 'student',
    },
    avatar: {
      type: String,
      default: '/images/avatars/avatar-1.jpg',
    },
    assignedProperties: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Property',
      },
    ],
    phone: {
      type: String,
      trim: true,
    },
    college: {
      type: String,
      trim: true,
    },
    company: {
      type: String,
      trim: true,
    },
    businessName: {
      type: String,
      trim: true,
    },
    vendorType: {
      type: String,
      enum: ['tiffin', 'dairy', 'produce', 'precut', 'furniture', 'multi'],
      default: 'multi',
    },
    serviceCity: {
      type: String,
      trim: true,
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
    addresses: [
      {
        label: { type: String, default: 'PG / Hostel' },
        line1: { type: String, required: true },
        landmark: String,
        city: { type: String, required: true },
        pincode: String,
        phone: String,
        isDefault: { type: Boolean, default: false },
      },
    ],
    savedProperties: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Property',
      },
    ],
    savedFurniture: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FurnitureListing',
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
