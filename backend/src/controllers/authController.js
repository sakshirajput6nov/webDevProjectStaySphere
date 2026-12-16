import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Property from '../models/Property.js';

const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'staysphere_super_secret_jwt_key_2026_student_platform',
    {
      expiresIn: '30d',
    }
  );
};

const formatUserPayload = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  college: user.college,
  company: user.company,
  businessName: user.businessName,
  vendorType: user.vendorType,
  serviceCity: user.serviceCity,
  avatar: user.avatar || '/images/avatars/avatar-1.jpg',
  addresses: user.addresses || [],
  savedProperties: user.savedProperties || [],
  savedFurniture: user.savedFurniture || [],
});

// @desc    Register a new user (student, owner, or vendor)
// @route   POST /api/auth/register
export const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      college,
      company,
      businessName,
      vendorType,
      serviceCity,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    // Role safety: public registration cannot create an 'admin'
    const allowedRole = ['owner', 'vendor'].includes(role) ? role : 'student';

    const userExists = await User.findOne({ email: email.toLowerCase().trim() });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: allowedRole,
      phone: phone?.trim(),
      college: college?.trim(),
      company: company?.trim(),
      businessName: businessName?.trim(),
      vendorType: allowedRole === 'vendor' ? vendorType || 'multi' : undefined,
      serviceCity: serviceCity?.trim(),
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: formatUserPayload(user),
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Server error during registration.',
    });
  }
};

// @desc    Login user & get JWT token
// @route   POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials.',
      });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: formatUserPayload(user),
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Server error during login.',
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password').populate('savedProperties');
    res.status(200).json({
      success: true,
      user,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// @desc    Update permitted profile fields
// @route   PUT /api/auth/profile
export const updateProfile = async (req, res) => {
  try {
    const { name, phone, college, company, businessName, serviceCity } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (college !== undefined && user.role === 'student') user.college = college.trim();
    if (company !== undefined && user.role === 'owner') user.company = company.trim();
    if (businessName !== undefined && user.role === 'vendor') user.businessName = businessName.trim();
    if (serviceCity !== undefined && user.role === 'vendor') user.serviceCity = serviceCity.trim();

    await user.save();

    res.status(200).json({
      success: true,
      user: formatUserPayload(user),
      message: 'Profile updated successfully.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Change password for currently authenticated user
// @route   PUT /api/auth/change-password
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password, new password, and confirmation are required.',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match.',
      });
    }

    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long and include both letters and numbers.',
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from your current password.',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    // Setting plain text triggers UserSchema pre-save bcryptjs hashing hook
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Your password has been changed securely.',
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Unable to update password right now.',
    });
  }
};

// @desc    Get saved delivery addresses
// @route   GET /api/auth/addresses
export const getAddresses = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('addresses');
    res.status(200).json(user?.addresses || []);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Add a saved delivery address
// @route   POST /api/auth/addresses
export const addAddress = async (req, res) => {
  try {
    const { label, line1, landmark, city, pincode, phone, isDefault } = req.body;
    if (!line1 || !city) {
      return res.status(400).json({ success: false, message: 'Street address and city are required.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (!user.addresses) user.addresses = [];
    if (isDefault) {
      user.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }

    user.addresses.push({
      label: label?.trim() || 'PG / Room',
      line1: line1.trim(),
      landmark: landmark?.trim(),
      city: city.trim(),
      pincode: pincode?.trim(),
      phone: phone?.trim() || user.phone,
      isDefault: isDefault || user.addresses.length === 0,
    });

    await user.save();
    res.status(201).json({ success: true, addresses: user.addresses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete a saved delivery address
// @route   DELETE /api/auth/addresses/:addressId
export const deleteAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.addresses = (user.addresses || []).filter(
      (a) => a._id.toString() !== req.params.addressId
    );
    await user.save();
    res.status(200).json({ success: true, addresses: user.addresses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get student's saved properties
// @route   GET /api/auth/saved-properties
export const getSavedProperties = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('savedProperties');
    const uniqueMap = new Map();
    for (const prop of user?.savedProperties || []) {
      if (prop && prop._id) {
        uniqueMap.set(prop._id.toString(), prop);
      }
    }
    res.status(200).json(Array.from(uniqueMap.values()));
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Toggle save/bookmark property
// @route   POST /api/auth/saved-properties/:propertyId
export const toggleSaveProperty = async (req, res) => {
  try {
    const { propertyId } = req.params;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Resolve property to canonical MongoDB document
    let propDoc = null;
    if (mongoose.Types.ObjectId.isValid(propertyId)) {
      propDoc = await Property.findById(propertyId);
    }
    if (!propDoc) {
      propDoc = await Property.findOne({ id: propertyId });
    }
    if (!propDoc) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }

    const propObjId = propDoc._id;
    const propIdStr = propObjId.toString();

    const currentIds = (user.savedProperties || []).map((id) => id.toString());
    const alreadySaved = currentIds.includes(propIdStr);

    let isSaved = false;
    if (alreadySaved) {
      user.savedProperties = (user.savedProperties || []).filter(
        (id) => id.toString() !== propIdStr
      );
      isSaved = false;
    } else {
      // Deduplicate defensively to guarantee zero duplicate saved records
      const dedupedSet = new Set(currentIds);
      dedupedSet.add(propIdStr);
      user.savedProperties = Array.from(dedupedSet).map(
        (id) => new mongoose.Types.ObjectId(id)
      );
      isSaved = true;
    }

    await user.save();

    res.status(200).json({
      success: true,
      isSaved,
      savedCount: user.savedProperties.length,
      savedPropertyIds: user.savedProperties.map((id) => id.toString()),
      message: isSaved ? 'Property saved to favorites.' : 'Property removed from favorites.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all users (admin only)
// @route   GET /api/auth/users
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// @desc    Update a user's role (admin only)
// @route   PATCH /api/auth/users/:id/role
export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['student', 'owner', 'vendor', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role specified.' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({
      success: true,
      user,
      message: `Updated ${user.name}'s role to ${role}.`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
