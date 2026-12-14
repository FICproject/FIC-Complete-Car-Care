import express from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Franchise } from '../models/Franchise.js';
import { Notification } from '../models/SupportAndAudit.js';
import { ok, fail, verifyJWT, signToken } from '../middleware/auth.js';

const DEMO_USERS = [
  { _id: 'demo-admin', name: 'Rajeshwari Nair (Admin)', email: 'admin@ficcccp.in', phone: '9000000001', role: 'admin', isActive: true, kycStatus: 'verified' },
  { _id: 'demo-franchise', name: 'Vikram Shetty', email: 'franchise@ficcccp.in', phone: '9000000002', role: 'franchise_owner', franchiseId: 'demo-fr-01', isActive: true, kycStatus: 'verified' },
  { _id: 'demo-pending', name: 'Suresh Gowda', email: 'pending@ficcccp.in', phone: '9000000003', role: 'franchise_owner', franchiseId: 'demo-fr-02', isActive: true, kycStatus: 'pending' },
  { _id: 'demo-servicesup', name: 'Karthik Narayanan', email: 'servicesup@ficcccp.in', phone: '9000000004', role: 'service_sup', isActive: true, kycStatus: 'verified' },
  { _id: 'demo-insurancesup', name: 'Meera Deshmukh', email: 'insurancesup@ficcccp.in', phone: '9000000005', role: 'insurance_sup', isActive: true, kycStatus: 'verified' },
  { _id: 'demo-tech', name: 'Rajesh Kumar', email: 'tech@ficcccp.in', phone: '9000000006', role: 'technician', franchiseId: 'demo-fr-01', isActive: true, kycStatus: 'verified' },
  { _id: 'demo-customer', name: 'Arjun Mehta', email: 'arjun@example.com', phone: '9000000007', role: 'customer', isActive: true, kycStatus: 'verified' },
];

const router = express.Router();

router.post('/register/customer', async (req, res) => {
  try {
    const { name, phone, email, password, referralCode } = req.body;
    if (!name || !phone || !email || !password) return fail(res, 'All required fields must be provided');
    const exists = await User.findOne({ $or: [{ phone }, { email: email.toLowerCase() }] });
    if (exists) return fail(res, 'Phone or email already registered', 409);

    let referredBy = null;
    if (referralCode) {
      const refUser = await User.findOne({ referralCode: referralCode.trim() });
      if (refUser) referredBy = refUser._id;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const myCode = `FIC-CUST-${Math.floor(1000 + Math.random() * 9000)}`;
    const user = await User.create({
      name,
      phone,
      email: email.toLowerCase(),
      passwordHash,
      role: 'customer',
      referralCode: myCode,
      referredBy,
    });

    const token = signToken(user, 'verified');
    return ok(res, 'Customer registered successfully', { token, user: { ...user.toObject(), passwordHash: undefined } }, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/register/franchise', async (req, res) => {
  try {
    const {
      name, phone, email, password, panNumber, aadhaarNumber,
      garageName, address, state, district, city, pincode, bayCount, premisesType, techCount,
      supportedModes, authorizedServices, gstin, tradeLicenseNo, bankDetails, mouSigned,
    } = req.body;

    if (!name || !phone || !email || !password || !garageName || !pincode) {
      return fail(res, 'Missing required franchise onboarding fields');
    }

    const exists = await User.findOne({ $or: [{ phone }, { email: email.toLowerCase() }] });
    if (exists) return fail(res, 'Phone or email already registered', 409);

    const passwordHash = await bcrypt.hash(password, 10);
    const owner = await User.create({
      name,
      phone,
      email: email.toLowerCase(),
      passwordHash,
      role: 'franchise_owner',
      referralCode: `FIC-FRN-${Math.floor(1000 + Math.random() * 9000)}`,
    });

    const franchise = await Franchise.create({
      ownerId: owner._id,
      garageName,
      address: address || `${city}, ${state}`,
      state: state || 'Karnataka',
      district: district || 'Bengaluru Urban',
      city: city || 'Bengaluru',
      pincode,
      approvedPincodes: [],
      authorizedServices: authorizedServices || ['Foam & Interior Detailing'],
      supportedModes: supportedModes || ['shop_visit'],
      bayCount: Number(bayCount) || 2,
      premisesType: premisesType || 'rented',
      techCount: Number(techCount) || 2,
      panNumber: panNumber || '',
      aadhaarNumber: aadhaarNumber || '',
      gstin: gstin || '',
      tradeLicenseNo: tradeLicenseNo || '',
      bankDetails: bankDetails || {},
      mouSigned: Boolean(mouSigned),
      kycStatus: 'pending',
    });

    owner.franchiseId = franchise._id;
    await owner.save();

    const token = signToken(owner, 'pending');
    return ok(res, 'Franchise application submitted for Admin review', { token, franchise }, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) return fail(res, 'Credentials required');

    if (mongoose.connection.readyState !== 1) {
      const idLower = identifier.trim().toLowerCase();
      const demo = DEMO_USERS.find((u) => u.email === idLower || u.phone === identifier.trim());
      if (!demo || password !== 'Password@123') {
        return fail(res, 'Invalid credentials (demo password: Password@123)', 401);
      }
      const franchise = demo.franchiseId
        ? { _id: demo.franchiseId, garageName: 'AutoCare Hub Indiranagar', kycStatus: demo.kycStatus, city: 'Bengaluru' }
        : null;
      const token = signToken(demo, demo.kycStatus, demo);
      return ok(res, 'Demo login successful (database offline)', { token, user: demo, kycStatus: demo.kycStatus, franchise });
    }

    const user = await User.findOne({
      $or: [{ phone: identifier.trim() }, { email: identifier.trim().toLowerCase() }],
    });
    if (!user || !user.isActive) return fail(res, 'Invalid credentials or inactive account', 401);

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return fail(res, 'Invalid credentials', 401);

    let kycStatus = 'verified';
    let franchise = null;
    if (user.role === 'franchise_owner' && user.franchiseId) {
      franchise = await Franchise.findById(user.franchiseId);
      kycStatus = franchise?.kycStatus || 'pending';
    } else if (user.franchiseId) {
      franchise = await Franchise.findById(user.franchiseId);
    }

    const token = signToken(user, kycStatus);
    const safeUser = user.toObject();
    delete safeUser.passwordHash;

    return ok(res, 'Login successful', { token, user: safeUser, kycStatus, franchise });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/me/profile', verifyJWT, async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return ok(res, 'Profile loaded', { user: req.user, franchise: null, notifications: [] });
    }
    const franchise = req.user.franchiseId ? await Franchise.findById(req.user.franchiseId) : null;
    const notifications = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(10);
    return ok(res, 'Profile loaded', { user: req.user, franchise, notifications });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/me/profile', verifyJWT, async (req, res) => {
  try {
    const { name, email, payoutUpiId, isOnDuty, skills, avatarUrl } = req.body;
    const updates = {};
    if (name) updates.name = name;
    if (email) updates.email = email.toLowerCase();
    if (payoutUpiId !== undefined) updates.payoutUpiId = payoutUpiId;
    if (isOnDuty !== undefined) updates.isOnDuty = isOnDuty;
    if (Array.isArray(skills)) updates.skills = skills;
    if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;

    const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-passwordHash');
    return ok(res, 'Profile updated', { user: updated });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/me/password', verifyJWT, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return fail(res, 'Current password and new password (min 6 chars) are required');
    }
    const user = await User.findById(req.user._id);
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) return fail(res, 'Current password is incorrect', 400);

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    return ok(res, 'Password updated successfully');
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
