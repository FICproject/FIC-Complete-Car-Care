import express from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Franchise } from '../models/Franchise.js';
import { ok, fail, verifyJWT, signToken } from '../middleware/auth.js';
import { addOfflineFranchise, getOfflineFranchiseById, addOfflineCustomer, getOfflineUserAccountStatus, getOfflineStaffByIdentifier } from '../offlineDemoRouter.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { notify } from '../services/notificationService.js';
import { Notification } from '../models/SupportAndAudit.js';

const DEMO_USERS = [
  {
    _id: 'demo-admin',
    name: 'Rajeshwari Nair (Admin)',
    email: 'admin@ficcccp.in',
    phone: '9000000001',
    altPhone: '9845011220',
    role: 'admin',
    employeeCode: 'FIC-ADM-001',
    designation: 'Chief Operations Administrator',
    assignedZone: 'National HQ — Bengaluru',
    address: '42 MG Road, Prestige Meridian Tower, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    dob: '1986-04-12',
    gender: 'Female',
    workShift: 'General (9 AM – 6 PM)',
    employmentType: 'Full-Time',
    joiningDate: '2022-01-15',
    referralCode: 'FIC-ADM-001',
    isActive: true,
    accountStatus: 'active',
    kycStatus: 'verified',
    createdAt: '2022-01-15T09:00:00.000Z',
  },
  {
    _id: 'demo-franchise',
    name: 'Vikram Shetty',
    email: 'franchise@ficcccp.in',
    phone: '9000000002',
    altPhone: '9845022331',
    role: 'franchise_owner',
    franchiseId: 'fr-01',
    employeeCode: 'FIC-FR-001',
    designation: 'Managing Partner — AutoCare Hub Indiranagar',
    assignedZone: 'Bengaluru East',
    address: '100 Feet Road, HAL 2nd Stage, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    dob: '1984-09-21',
    gender: 'Male',
    joiningDate: '2023-03-10',
    referralCode: 'FIC-FRN-001',
    isActive: true,
    accountStatus: 'active',
    kycStatus: 'verified',
    createdAt: '2023-03-10T09:00:00.000Z',
  },
  {
    _id: 'demo-pending',
    name: 'Suresh Gowda',
    email: 'pending@ficcccp.in',
    phone: '9000000003',
    role: 'franchise_owner',
    franchiseId: 'fr-02',
    designation: 'Franchise Applicant',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560066',
    isActive: true,
    accountStatus: 'active',
    kycStatus: 'pending',
    createdAt: '2025-11-02T09:00:00.000Z',
  },
  {
    _id: 'demo-servicesup',
    name: 'Karthik Narayanan',
    email: 'servicesup@ficcccp.in',
    phone: '9000000004',
    altPhone: '9845044552',
    role: 'service_sup',
    employeeCode: 'FIC-SRV-104',
    designation: 'Regional Service Quality Supervisor',
    assignedZone: 'Bengaluru Metro & Mysuru',
    address: '18 Indiranagar 12th Main, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    dob: '1989-11-08',
    gender: 'Male',
    workShift: 'Morning (8 AM – 5 PM)',
    employmentType: 'Full-Time',
    joiningDate: '2023-06-01',
    reportingManager: 'Rajeshwari Nair',
    referralCode: 'FIC-SRV-104',
    isActive: true,
    accountStatus: 'active',
    kycStatus: 'verified',
    createdAt: '2023-06-01T09:00:00.000Z',
  },
  {
    _id: 'demo-insurancesup',
    name: 'Meera Deshmukh',
    email: 'insurancesup@ficcccp.in',
    phone: '9000000005',
    altPhone: '9845055663',
    role: 'insurance_sup',
    employeeCode: 'FIC-INS-208',
    designation: 'Lead Motor Insurance Supervisor',
    assignedZone: 'South India Underwriting Desk',
    address: '27 Koramangala 4th Block, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560034',
    dob: '1991-02-19',
    gender: 'Female',
    workShift: 'General (9 AM – 6 PM)',
    employmentType: 'Full-Time',
    joiningDate: '2023-08-14',
    reportingManager: 'Rajeshwari Nair',
    irdaiLicenseNo: 'IRDAI-POS-449120',
    referralCode: 'FIC-INS-208',
    isActive: true,
    accountStatus: 'active',
    kycStatus: 'verified',
    createdAt: '2023-08-14T09:00:00.000Z',
  },
  {
    _id: 'demo-tech',
    name: 'Rajesh Kumar',
    email: 'tech@ficcccp.in',
    phone: '9000000006',
    altPhone: '9845099887',
    role: 'technician',
    franchiseId: 'fr-01',
    employeeCode: 'EMP-2041',
    designation: 'Senior Automobile Technician',
    assignedZone: 'Indiranagar Hub',
    address: '74 Domlur 2nd Stage, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560071',
    dob: '1994-06-15',
    gender: 'Male',
    workShift: 'Day (8:30 AM – 6:30 PM)',
    employmentType: 'Full-Time',
    joiningDate: '2022-04-10',
    experienceYears: 6,
    payoutUpiId: 'rajesh.tech@okicici',
    skills: ['Engine Diagnostics', 'AC & Electrical', 'Brake Systems', 'EV Hybrid'],
    isOnDuty: true,
    referralCode: 'FIC-TECH-2041',
    isActive: true,
    accountStatus: 'active',
    kycStatus: 'verified',
    createdAt: '2022-04-10T09:00:00.000Z',
  },
  {
    _id: 'demo-customer',
    name: 'Arjun Mehta',
    email: 'arjun@example.com',
    phone: '9000000007',
    altPhone: '9880123456',
    role: 'customer',
    address: 'Flat 402, Palm Grove Residency, HSR Layout Sector 2',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560102',
    dob: '1992-07-24',
    gender: 'Male',
    referralCode: 'FIC-CUST-4821',
    isActive: true,
    accountStatus: 'active',
    kycStatus: 'verified',
    createdAt: '2024-02-18T09:00:00.000Z',
  },
];
const OFFLINE_REGISTERED_USERS = [];
const DEMO_PASSWORD_HASHES = new Map();

function sanitizeAvatarUrl(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed) && trimmed.length <= 2_800_000) {
    return trimmed;
  }
  if (/^https:\/\/[^\s"'<>]+$/i.test(trimmed) && trimmed.length <= 500) {
    return trimmed;
  }
  return null;
}

function buildSanitizedProfileUpdates(body = {}, userRole = 'customer') {
  const updates = {};
  const clamp = (v, max = 140) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);
  const isStaff = ['technician', 'service_sup', 'insurance_sup', 'franchise_owner', 'admin'].includes(userRole);

  if (typeof body.name === 'string') {
    const cleanName = body.name.trim().slice(0, 80);
    if (cleanName.length < 2) {
      return { error: 'Full name must be at least 2 characters.' };
    }
    updates.name = cleanName;
  }
  if (typeof body.email === 'string') {
    const cleanEmail = body.email.trim().toLowerCase().slice(0, 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { error: 'Please enter a valid email address.' };
    }
    updates.email = cleanEmail;
  }
  if (typeof body.phone === 'string' && body.phone.trim()) {
    const cleanPhone = body.phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      return { error: 'Mobile number must be a valid 10-digit number.' };
    }
    updates.phone = cleanPhone;
  }
  if (typeof body.altPhone === 'string') {
    const raw = body.altPhone.trim();
    if (!raw) {
      updates.altPhone = '';
    } else {
      const digits = raw.replace(/\D/g, '').slice(-10);
      if (digits.length !== 10) {
        return { error: 'Alternate contact number must be 10 digits.' };
      }
      updates.altPhone = digits;
    }
  }
  if (typeof body.pincode === 'string') {
    const rawPin = body.pincode.trim();
    if (!rawPin) {
      updates.pincode = '';
    } else {
      const digits = rawPin.replace(/\D/g, '').slice(0, 6);
      if (digits.length !== 6) {
        return { error: 'PIN code must be 6 digits.' };
      }
      updates.pincode = digits;
    }
  }
  if (typeof body.address === 'string') updates.address = clamp(body.address, 240);
  if (typeof body.city === 'string') updates.city = clamp(body.city, 60);
  if (typeof body.state === 'string') updates.state = clamp(body.state, 60);
  if (typeof body.dob === 'string') updates.dob = clamp(body.dob, 20);
  if (typeof body.gender === 'string' && ['', 'Male', 'Female', 'Other', 'Prefer not to say'].includes(body.gender.trim())) {
    updates.gender = body.gender.trim();
  }
  if (isStaff) {
    if (typeof body.assignedZone === 'string') updates.assignedZone = clamp(body.assignedZone, 80);
    if (typeof body.designation === 'string') updates.designation = clamp(body.designation, 80);
    if (typeof body.workShift === 'string') updates.workShift = clamp(body.workShift, 60);
    if (typeof body.payoutUpiId === 'string') updates.payoutUpiId = clamp(body.payoutUpiId, 80);
    if (body.isOnDuty !== undefined) updates.isOnDuty = Boolean(body.isOnDuty);
    if (Array.isArray(body.skills)) {
      updates.skills = body.skills
        .filter((s) => typeof s === 'string' && s.trim())
        .map((s) => s.trim().slice(0, 50))
        .slice(0, 15);
    }
  }
  if (body.avatarUrl !== undefined) {
    const safeAvatar = sanitizeAvatarUrl(body.avatarUrl);
    if (safeAvatar === null) {
      return { error: 'Invalid profile image format. Please upload a PNG, JPG, or WebP image under 2MB.' };
    }
    updates.avatarUrl = safeAvatar;
  }
  if (body.emergencyContact && typeof body.emergencyContact === 'object') {
    updates.emergencyContact = {
      name: clamp(body.emergencyContact.name || '', 80) || '',
      relation: clamp(body.emergencyContact.relation || '', 40) || '',
      phone: typeof body.emergencyContact.phone === 'string'
        ? body.emergencyContact.phone.replace(/\D/g, '').slice(-10)
        : '',
    };
  }
  return { updates };
}

function findOfflineAccount(id, email) {
  const byId =
    OFFLINE_REGISTERED_USERS.find((u) => String(u._id) === String(id)) ||
    DEMO_USERS.find((u) => String(u._id) === String(id));
  if (byId) return byId;
  if (email) {
    const low = String(email).toLowerCase();
    return (
      OFFLINE_REGISTERED_USERS.find((u) => u.email === low) ||
      DEMO_USERS.find((u) => u.email === low) ||
      null
    );
  }
  return null;
}

function buildApplicationStatusPayload(user, franchise, kycStatus) {
  return {
    portalAccessGranted: false,
    kycStatus,
    applicationStatus: {
      applicationRef: franchise?.applicationRef || `FRN-APP-${String(franchise?._id || '').slice(-5).toUpperCase()}`,
      garageName: franchise?.garageName || 'Your Franchise Hub',
      partnerProfile: franchise?.partnerProfile || 'Franchise Partner',
      ownerName: user?.name || franchise?.ownerId?.name || '',
      email: user?.email || franchise?.ownerId?.email || '',
      phone: user?.phone || franchise?.ownerId?.phone || '',
      city: franchise?.city || '',
      state: franchise?.state || '',
      pincode: franchise?.pincode || '',
      bayCount: franchise?.bayCount || 0,
      techCount: franchise?.techCount || 0,
      authorizedServices: franchise?.authorizedServices || [],
      submittedAt: franchise?.createdAt || new Date().toISOString(),
      rejectionReason: franchise?.rejectionReason || '',
      lastEmailNotification: franchise?.lastEmailNotification || null,
    },
  };
}

const router = express.Router();

router.post('/register/customer', async (req, res) => {
  try {
    const { name, phone, email, password, city, pincode, primaryVehicle, referralCode } = req.body || {};
    if (
      typeof name !== 'string' ||
      typeof phone !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() || !phone.trim() || !email.trim() || password.length < 6
    ) {
      return fail(res, 'Full name, mobile number, email, and a password (min 6 chars) are required');
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      return fail(res, 'Please enter a valid 10-digit mobile number');
    }
    const cleanCity = typeof city === 'string' ? city.trim() : '';
    const cleanPincode = typeof pincode === 'string' ? pincode.replace(/\D/g, '').slice(0, 6) : '';
    if (cleanPincode && cleanPincode.length !== 6) {
      return fail(res, 'Please enter a valid 6-digit service pincode');
    }
    const cleanRefCode = typeof referralCode === 'string' ? referralCode.trim().toUpperCase() : '';
    const allowedFuels = ['Petrol', 'Diesel', 'EV', 'CNG', 'Hybrid', ''];
    const cleanRegNo = typeof primaryVehicle?.regNumber === 'string'
      ? primaryVehicle.regNumber.trim().toUpperCase().slice(0, 18)
      : '';
    const cleanFuel = typeof primaryVehicle?.fuelType === 'string' && allowedFuels.includes(primaryVehicle.fuelType)
      ? primaryVehicle.fuelType
      : '';

    const passwordHash = await hashPassword(password);
    const myCode = `FIC-CUST-${Math.floor(1000 + Math.random() * 9000)}`;

    if (mongoose.connection.readyState !== 1) {
      const existsOffline = [...DEMO_USERS, ...OFFLINE_REGISTERED_USERS].some(
        (u) => u.email === cleanEmail || u.phone === cleanPhone
      );
      if (existsOffline) return fail(res, 'Phone or email already registered', 409);

      const customerRecord = {
        _id: `cust-${Date.now()}`,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        passwordHash,
        role: 'customer',
        city: cleanCity,
        pincode: cleanPincode,
        primaryVehicle: cleanRegNo ? { regNumber: cleanRegNo, fuelType: cleanFuel || 'Petrol' } : { regNumber: '', fuelType: '' },
        referralCode: myCode,
        referredByCode: cleanRefCode,
        isActive: true,
        kycStatus: 'verified',
        createdAt: new Date().toISOString(),
      };
      OFFLINE_REGISTERED_USERS.push(customerRecord);
      const safeUser = { ...customerRecord };
      delete safeUser.passwordHash;
      addOfflineCustomer(safeUser);
      const token = signToken(safeUser, 'verified', safeUser);
      return ok(res, 'Customer registered successfully', { token, user: safeUser }, 201);
    }

    const exists = await User.findOne({ $or: [{ phone: cleanPhone }, { email: cleanEmail }] });
    if (exists) return fail(res, 'Phone or email already registered', 409);

    let referredBy = null;
    if (cleanRefCode) {
      const refUser = await User.findOne({ referralCode: cleanRefCode });
      if (refUser) referredBy = refUser._id;
    }

    const user = await User.create({
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      passwordHash,
      role: 'customer',
      city: cleanCity,
      pincode: cleanPincode,
      primaryVehicle: cleanRegNo ? { regNumber: cleanRegNo, fuelType: cleanFuel || 'Petrol' } : { regNumber: '', fuelType: '' },
      referralCode: myCode,
      referredBy,
      referredByCode: cleanRefCode,
    });

    notify({
      userId: user._id,
      title: 'Welcome to FIC CCCP',
      body: `Hi ${user.name}, your account is ready. Explore verified car care, roadside assistance, and insurance in one place.`,
      category: 'system',
      subCategory: 'welcome',
      priority: 'normal',
      eventKey: 'auth.customer_registered',
      link: '/services',
      mobileScreen: 'Home',
      entityType: 'user',
      entityId: user._id,
    }).catch(() => { });

    const token = signToken(user, 'verified');
    return ok(res, 'Customer registered successfully', { token, user: { ...user.toObject(), passwordHash: undefined } }, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/check-technician-exists', async (req, res) => {
  try {
    const { mobile, email } = req.body || {};
    const cleanPhone = String(mobile || '').replace(/\D/g, '').slice(-10);
    const cleanEmail = String(email || '').toLowerCase().trim();

    if (mongoose.connection.readyState !== 1) {
      const allOffline = [...DEMO_USERS, ...OFFLINE_REGISTERED_USERS];
      const mobileExists = Boolean(cleanPhone && allOffline.some((u) => String(u.phone || '').replace(/\D/g, '').endsWith(cleanPhone)));
      const emailExists = Boolean(cleanEmail && allOffline.some((u) => String(u.email || '').toLowerCase() === cleanEmail));
      return ok(res, 'Checked', { mobileExists, emailExists });
    }

    const [byPhone, byEmail] = await Promise.all([
      cleanPhone ? User.findOne({ phone: { $regex: `${cleanPhone}$` } }).select('_id').lean() : null,
      cleanEmail ? User.findOne({ email: cleanEmail }).select('_id').lean() : null,
    ]);
    return ok(res, 'Checked', {
      mobileExists: Boolean(byPhone),
      emailExists: Boolean(byEmail),
    });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/register/technician', async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      password,
      skills,
      city,
      state,
      pincode,
      address,
      experienceYears,
      dob,
      gender,
      employeeCode,
    } = req.body || {};

    if (!name || !phone || !email || !password) {
      return fail(res, 'name, phone, email and password are required', 400);
    }

    const cleanPhone = String(phone).trim();
    const cleanEmail = String(email).toLowerCase().trim();
    const cleanName = String(name).trim();

    if (mongoose.connection.readyState !== 1) {
      const existsOffline = [...DEMO_USERS, ...OFFLINE_REGISTERED_USERS].some(
        (u) => u.phone === cleanPhone || u.email === cleanEmail
      );
      if (existsOffline) return fail(res, 'Phone or email already registered', 409);

      const passwordHash = await hashPassword(password);
      const techRecord = {
        _id: `offline-tech-${Date.now()}`,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        passwordHash,
        role: 'technician',
        franchiseId: null,
        registrationSource: 'direct',
        isDirectTechnician: true,
        accountStatus: 'pending',
        isActive: true,
        employeeCode: employeeCode || `FIC-TECH-${Math.floor(100 + Math.random() * 899)}`,
        skills: Array.isArray(skills) ? skills : [],
        city: city ? String(city).trim() : '',
        state: state ? String(state).trim() : '',
        pincode: pincode ? String(pincode).trim() : '',
        address: address ? String(address).trim() : '',
        experienceYears: Number(experienceYears) || 0,
        dob: dob || '',
        gender: gender || '',
        createdAt: new Date().toISOString(),
      };
      OFFLINE_REGISTERED_USERS.push(techRecord);
      const token = signToken(techRecord, 'pending');
      const { passwordHash: _ph, ...safeUser } = techRecord;
      return ok(res, 'Technician registered successfully', { token, user: safeUser }, 201);
    }

    const exists = await User.findOne({ $or: [{ phone: cleanPhone }, { email: cleanEmail }] });
    if (exists) return fail(res, 'Phone or email already registered', 409);

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      passwordHash,
      role: 'technician',
      franchiseId: null,
      registrationSource: 'direct',
      isDirectTechnician: true,
      accountStatus: 'pending',
      isActive: true,
      employeeCode: employeeCode || `FIC-TECH-${Math.floor(100 + Math.random() * 899)}`,
      skills: Array.isArray(skills) ? skills : [],
      city: city ? String(city).trim() : '',
      state: state ? String(state).trim() : '',
      pincode: pincode ? String(pincode).trim() : '',
      address: address ? String(address).trim() : '',
      experienceYears: Number(experienceYears) || 0,
      dob: dob || '',
      gender: gender || '',
    });

    const token = signToken(user, 'pending');
    return ok(res, 'Technician registered successfully', { token, user: { ...user.toObject(), passwordHash: undefined } }, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/register/franchise', async (req, res) => {
  try {
    const {
      partnerProfile, name, phone, alternateMobile, gender, dob, email, password, panNumber, aadhaarNumber,
      garageName, address, state, district, city, pincode, bayCount, premisesType, techCount,
      supportedModes, authorizedServices, gstin, tradeLicenseNo, bankDetails, kycDocs, mouSigned,
    } = req.body || {};

    if (
      typeof name !== 'string' ||
      typeof phone !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      typeof garageName !== 'string' ||
      typeof pincode !== 'string' ||
      !name.trim() || !phone.trim() || !email.trim() || password.length < 6 || !garageName.trim() || !pincode.trim()
    ) {
      return fail(res, 'Missing required franchise onboarding fields');
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const appCode = `FRN-APP-${String(Math.floor(10000 + Math.random() * 90000))}`;
    const passwordHash = await hashPassword(password);

    if (mongoose.connection.readyState !== 1) {
      const existsOffline = [...DEMO_USERS, ...OFFLINE_REGISTERED_USERS].some(
        (u) => u.email === cleanEmail || u.phone === cleanPhone
      );
      if (existsOffline) return fail(res, 'Phone or email already registered', 409);

      const ownerId = `fr-owner-${Date.now()}`;
      const franchiseId = `fr-${Date.now()}`;
      const ownerRecord = {
        _id: ownerId,
        name: name.trim(),
        phone: cleanPhone,
        alternateMobile: String(alternateMobile || '').trim(),
        gender: String(gender || '').trim(),
        dob: String(dob || '').trim(),
        address: String(address || '').trim(),
        city: String(city || '').trim(),
        state: String(state || '').trim(),
        pincode: String(pincode || '').trim(),
        email: cleanEmail,
        role: 'franchise_owner',
        franchiseId,
        isActive: true,
        kycStatus: 'pending',
        passwordHash,
      };
      const franchiseRecord = {
        _id: franchiseId,
        applicationRef: appCode,
        franchiseCode: null,
        partnerProfile: typeof partnerProfile === 'string' && partnerProfile.trim() ? partnerProfile.trim() : 'Existing Garage Owner',
        ownerId,
        garageName: garageName.trim(),
        address: typeof address === 'string' && address.trim() ? address.trim() : `${city || 'Bengaluru'}, ${state || 'Karnataka'}`,
        state: typeof state === 'string' && state.trim() ? state.trim() : 'Karnataka',
        district: typeof district === 'string' && district.trim() ? district.trim() : (city || 'Bengaluru Urban'),
        city: typeof city === 'string' && city.trim() ? city.trim() : 'Bengaluru',
        pincode: pincode.trim(),
        approvedPincodes: [],
        authorizedServices: Array.isArray(authorizedServices) && authorizedServices.length
          ? authorizedServices.map((s) => String(s))
          : ['Periodic Maintenance', 'Foam & Interior Detailing'],
        supportedModes: Array.isArray(supportedModes) && supportedModes.length
          ? supportedModes.filter((m) => m === 'shop_visit' || m === 'doorstep')
          : ['shop_visit'],
        bayCount: Number(bayCount) || 2,
        premisesType: premisesType === 'owned' ? 'owned' : 'rented',
        techCount: Number(techCount) || 2,
        panNumber: typeof panNumber === 'string' ? panNumber.trim().toUpperCase() : '',
        aadhaarNumber: typeof aadhaarNumber === 'string' ? aadhaarNumber.trim() : '',
        gstin: typeof gstin === 'string' ? gstin.trim().toUpperCase() : '',
        tradeLicenseNo: typeof tradeLicenseNo === 'string' ? tradeLicenseNo.trim() : '',
        bankDetails: {
          accountHolder: String(bankDetails?.accountHolder || '').trim(),
          accountNumber: String(bankDetails?.accountNumber || '').trim(),
          ifsc: String(bankDetails?.ifsc || '').trim().toUpperCase(),
          upiId: String(bankDetails?.upiId || '').trim(),
        },
        kycDocs: {
          gstDocUrl: String(kycDocs?.gstDocUrl || ''),
          bankProofUrl: String(kycDocs?.bankProofUrl || ''),
          mouPdfUrl: String(kycDocs?.mouPdfUrl || ''),
          garagePhotos: Array.isArray(kycDocs?.garagePhotos) ? kycDocs.garagePhotos.map((p) => String(p)) : [],
        },
        mouSigned: Boolean(mouSigned),
        royaltyRule: { type: 'percentage', value: 15 },
        kycStatus: 'pending',
        rejectionReason: '',
        createdAt: new Date().toISOString(),
      };
      OFFLINE_REGISTERED_USERS.push(ownerRecord);
      addOfflineFranchise(ownerRecord, franchiseRecord);
      const safeUser = { ...ownerRecord };
      delete safeUser.passwordHash;
      return ok(
        res,
        'Franchise application submitted for Admin review. You will be notified by email once approved.',
        { portalAccessGranted: false, token: null, kycStatus: 'pending', user: safeUser, franchise: franchiseRecord },
        201
      );
    }

    const exists = await User.findOne({ $or: [{ phone: cleanPhone }, { email: cleanEmail }] });
    if (exists) return fail(res, 'Phone or email already registered', 409);

    const owner = await User.create({
      name: name.trim(),
      phone: cleanPhone,
      alternateMobile: String(alternateMobile || '').trim(),
      gender: String(gender || '').trim(),
      dob: String(dob || '').trim(),
      address: String(address || '').trim(),
      city: String(city || '').trim(),
      state: String(state || '').trim(),
      pincode: String(pincode || '').trim(),
      email: cleanEmail,
      passwordHash,
      role: 'franchise_owner',
      referralCode: `FIC-FRN-${Math.floor(1000 + Math.random() * 9000)}`,
    });

    const franchise = await Franchise.create({
      ownerId: owner._id,
      applicationRef: appCode,
      partnerProfile: typeof partnerProfile === 'string' && partnerProfile.trim() ? partnerProfile.trim() : 'Existing Garage Owner',
      garageName: garageName.trim(),
      address: typeof address === 'string' && address.trim() ? address.trim() : `${city || 'Bengaluru'}, ${state || 'Karnataka'}`,
      state: typeof state === 'string' && state.trim() ? state.trim() : 'Karnataka',
      district: typeof district === 'string' && district.trim() ? district.trim() : (city || 'Bengaluru Urban'),
      city: typeof city === 'string' && city.trim() ? city.trim() : 'Bengaluru',
      pincode: pincode.trim(),
      approvedPincodes: [],
      authorizedServices: Array.isArray(authorizedServices) && authorizedServices.length
        ? authorizedServices.map((s) => String(s))
        : ['Foam & Interior Detailing'],
      supportedModes: Array.isArray(supportedModes) && supportedModes.length
        ? supportedModes.filter((m) => m === 'shop_visit' || m === 'doorstep')
        : ['shop_visit'],
      bayCount: Number(bayCount) || 2,
      premisesType: premisesType === 'owned' ? 'owned' : 'rented',
      techCount: Number(techCount) || 2,
      panNumber: typeof panNumber === 'string' ? panNumber.trim().toUpperCase() : '',
      aadhaarNumber: typeof aadhaarNumber === 'string' ? aadhaarNumber.trim() : '',
      gstin: typeof gstin === 'string' ? gstin.trim().toUpperCase() : '',
      tradeLicenseNo: typeof tradeLicenseNo === 'string' ? tradeLicenseNo.trim() : '',
      bankDetails: {
        accountHolder: String(bankDetails?.accountHolder || '').trim(),
        accountNumber: String(bankDetails?.accountNumber || '').trim(),
        ifsc: String(bankDetails?.ifsc || '').trim().toUpperCase(),
        upiId: String(bankDetails?.upiId || '').trim(),
      },
      kycDocs: {
        gstDocUrl: String(kycDocs?.gstDocUrl || ''),
        bankProofUrl: String(kycDocs?.bankProofUrl || ''),
        mouPdfUrl: String(kycDocs?.mouPdfUrl || ''),
        garagePhotos: Array.isArray(kycDocs?.garagePhotos) ? kycDocs.garagePhotos.map((p) => String(p)) : [],
      },
      mouSigned: Boolean(mouSigned),
      kycStatus: 'pending',
    });

    owner.franchiseId = franchise._id;
    await owner.save();
    req.app?.get('io')?.emit?.('new_franchise_application', {
      franchiseId: franchise._id,
      franchiseCode: appCode,
    });

    notify({
      userId: owner._id,
      franchiseId: franchise._id,
      title: 'Franchise Application Received',
      body: `Your application for ${franchise.garageName} (${appCode}) is under Admin review.`,
      category: 'kyc',
      subCategory: 'kyc_submitted',
      priority: 'high',
      eventKey: 'franchise.application_submitted',
      link: '/franchise-portal',
      mobileScreen: 'Dashboard',
      entityType: 'franchise',
      entityId: franchise._id,
    }).catch(() => { });
    notify({
      roles: ['admin', 'service_sup'],
      franchiseId: franchise._id,
      title: 'New Franchise KYC Application',
      body: `${franchise.garageName} (${franchise.city}, ${franchise.pincode}) submitted KYC for review (${appCode}).`,
      category: 'kyc',
      subCategory: 'kyc_review_needed',
      priority: 'high',
      eventKey: 'franchise.kyc_pending',
      link: '/admin-portal/franchises',
      mobileScreen: 'Franchises',
      entityType: 'franchise',
      entityId: franchise._id,
    }).catch(() => { });

    return ok(
      res,
      'Franchise application submitted for Admin review. You will be notified by email once approved.',
      { portalAccessGranted: false, token: null, kycStatus: 'pending', user: { ...owner.toObject(), passwordHash: undefined }, franchise },
      201
    );
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/login', async (req, res) => {
  try {
    const rawId = req.body?.identifier ?? req.body?.email ?? req.body?.phone;
    const { password } = req.body || {};
    if (typeof rawId !== 'string' || typeof password !== 'string' || !rawId.trim() || !password) {
      return fail(res, 'Credentials required');
    }

    const cleanId = rawId.trim();
    const idLower = cleanId.toLowerCase();

    // Wait briefly if MongoDB is still connecting on a cold start (prevents false 401 "Invalid credentials")
    if (mongoose.connection.readyState === 2) {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 8000);
        const done = () => {
          clearTimeout(timer);
          mongoose.connection.off('connected', done);
          mongoose.connection.off('error', done);
          resolve();
        };
        mongoose.connection.once('connected', done);
        mongoose.connection.once('error', done);
      });
    }

    if (mongoose.connection.readyState !== 1) {
      const registered = OFFLINE_REGISTERED_USERS.find(
        (u) => u.email === idLower || u.phone === cleanId
      );
      if (registered) {
        const { valid: validPw, needsUpgrade } = await verifyPassword(password, registered.passwordHash);
        if (!validPw) return fail(res, 'Invalid credentials', 401);
        if (needsUpgrade) {
          hashPassword(password).then((h) => { registered.passwordHash = h; }).catch(() => { });
        }

        const liveAcc = getOfflineUserAccountStatus({
          id: registered._id,
          email: registered.email,
          phone: registered.phone,
        });
        if (!liveAcc.isActive || liveAcc.accountStatus === 'suspended' || liveAcc.accountStatus === 'dismissed') {
          const msg =
            liveAcc.accountStatus === 'dismissed'
              ? `Your account has been dismissed and access has been permanently revoked.${liveAcc.statusReason ? ` Reason: ${liveAcc.statusReason}` : ''}`
              : `Your account is currently suspended.${liveAcc.statusReason ? ` Reason: ${liveAcc.statusReason}` : ''}`;
          return fail(res, msg, 403);
        }

        const liveFranchise = getOfflineFranchiseById(registered.franchiseId);
        const liveStatus = liveFranchise?.kycStatus || registered.kycStatus || 'pending';

        if (registered.role === 'franchise_owner' && liveStatus !== 'verified') {
          const msg =
            liveStatus === 'dismissed'
              ? `Your franchise partnership has been dismissed by Main Admin.${liveFranchise?.rejectionReason ? ` Reason: ${liveFranchise.rejectionReason}` : ''}`
              : liveStatus === 'suspended'
                ? `Your franchise account is currently suspended by Main Admin.${liveFranchise?.rejectionReason ? ` Reason: ${liveFranchise.rejectionReason}` : ''}`
                : liveStatus === 'rejected'
                  ? 'Your franchise application was not approved by Main Admin.'
                  : 'Your franchise application is pending Main Admin verification. Portal access will unlock once approved.';
          return res.status(403).json({
            success: false,
            message: msg,
            data: buildApplicationStatusPayload(registered, liveFranchise, liveStatus),
          });
        }

        const safeUser = { ...registered, kycStatus: liveStatus };
        delete safeUser.passwordHash;
        const token = signToken(safeUser, liveStatus, safeUser);
        return ok(res, 'Login successful', {
          portalAccessGranted: true,
          token,
          user: safeUser,
          kycStatus: liveStatus,
          franchise: liveFranchise || null,
        });
      }

      const demo = DEMO_USERS.find((u) => u.email === idLower || u.phone === cleanId) || getOfflineStaffByIdentifier(cleanId);
      let validDemoPw = false;
      if (demo) {
        const customHash = DEMO_PASSWORD_HASHES.get(demo._id);
        if (customHash) {
          const checked = await verifyPassword(password, customHash);
          validDemoPw = checked.valid;
          if (checked.needsUpgrade) {
            hashPassword(password).then((h) => DEMO_PASSWORD_HASHES.set(demo._id, h)).catch(() => { });
          }
        } else {
          validDemoPw = password === 'Password@123';
        }
      }
      if (!demo || !validDemoPw) {
        return fail(res, 'Invalid credentials', 401);
      }

      const demoLiveAcc = getOfflineUserAccountStatus({
        id: demo._id,
        email: demo.email,
        phone: demo.phone,
      });
      if (!demoLiveAcc.isActive || demoLiveAcc.accountStatus === 'suspended' || demoLiveAcc.accountStatus === 'dismissed') {
        const msg =
          demoLiveAcc.accountStatus === 'dismissed'
            ? `Your account has been dismissed and access has been permanently revoked.${demoLiveAcc.statusReason ? ` Reason: ${demoLiveAcc.statusReason}` : ''}`
            : `Your account is currently suspended.${demoLiveAcc.statusReason ? ` Reason: ${demoLiveAcc.statusReason}` : ''}`;
        return fail(res, msg, 403);
      }

      const liveFranchise = demo.franchiseId ? getOfflineFranchiseById(demo.franchiseId) : null;
      const liveStatus = demo.role === 'franchise_owner'
        ? (liveFranchise?.kycStatus || demo.kycStatus || 'pending')
        : demo.kycStatus;

      if (demo.role === 'franchise_owner' && liveStatus !== 'verified') {
        const msg =
          liveStatus === 'dismissed'
            ? `Your franchise partnership has been dismissed by Main Admin.${liveFranchise?.rejectionReason ? ` Reason: ${liveFranchise.rejectionReason}` : ''}`
            : liveStatus === 'suspended'
              ? `Your franchise account is currently suspended by Main Admin.${liveFranchise?.rejectionReason ? ` Reason: ${liveFranchise.rejectionReason}` : ''}`
              : liveStatus === 'rejected'
                ? 'Your franchise application was not approved by Main Admin.'
                : 'Your franchise application is pending Main Admin verification. Portal access will unlock once approved.';
        return res.status(403).json({
          success: false,
          message: msg,
          data: buildApplicationStatusPayload(demo, liveFranchise, liveStatus),
        });
      }

      const safeDemo = { ...demo, kycStatus: liveStatus };
      const token = signToken(safeDemo, liveStatus, safeDemo);
      return ok(res, 'Demo login successful (database offline)', {
        portalAccessGranted: true,
        token,
        user: safeDemo,
        kycStatus: liveStatus,
        franchise: liveFranchise,
      });
    }

    const userQuery = cleanId.includes('@')
      ? { email: idLower }
      : { $or: [{ phone: cleanId }, { email: idLower }] };
    const user = await User.findOne(userQuery).select('-pushTokens -__v').lean();
    if (!user) return fail(res, 'Invalid credentials', 401);

    const { valid, needsUpgrade } = await verifyPassword(password, user.passwordHash);
    if (!valid) return fail(res, 'Invalid credentials', 401);

    if (needsUpgrade) {
      setImmediate(() => {
        hashPassword(password)
          .then((upgradedHash) => User.updateOne({ _id: user._id }, { $set: { passwordHash: upgradedHash } }))
          .catch(() => { });
      });
    }

    if (!user.isActive || user.accountStatus === 'suspended' || user.accountStatus === 'dismissed') {
      const msg =
        user.accountStatus === 'dismissed'
          ? `Your account has been dismissed and access has been permanently revoked.${user.statusReason ? ` Reason: ${user.statusReason}` : ''}`
          : `Your account is currently suspended.${user.statusReason ? ` Reason: ${user.statusReason}` : ''}`;
      return fail(res, msg, 403);
    }

    let kycStatus = 'verified';
    let franchise = null;
    if (user.franchiseId) {
      franchise = await Franchise.findById(user.franchiseId).select('-kycDocs -__v').lean();
    }
    if (user.role === 'franchise_owner' && user.franchiseId) {
      kycStatus = franchise?.kycStatus || 'pending';
      if (kycStatus !== 'verified') {
        const msg =
          kycStatus === 'dismissed'
            ? `Your franchise partnership has been dismissed by Main Admin.${franchise?.rejectionReason ? ` Reason: ${franchise.rejectionReason}` : ''}`
            : kycStatus === 'suspended'
              ? `Your franchise account is currently suspended by Main Admin.${franchise?.rejectionReason ? ` Reason: ${franchise.rejectionReason}` : ''}`
              : kycStatus === 'rejected'
                ? 'Your franchise application was not approved by Main Admin.'
                : 'Your franchise application is pending Main Admin verification. Portal access will unlock once approved.';
        return res.status(403).json({
          success: false,
          message: msg,
          data: buildApplicationStatusPayload(user, franchise, kycStatus),
        });
      }
    }

    const token = signToken(user, kycStatus);
    const safeUser = { ...user };
    delete safeUser.passwordHash;

    return ok(res, 'Login successful', { portalAccessGranted: true, token, user: safeUser, kycStatus, franchise });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/me', verifyJWT, async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const liveAccount = findOfflineAccount(req.user._id, req.user.email);
      const mergedUser = liveAccount ? { ...req.user, ...liveAccount } : { ...req.user };
      delete mergedUser.passwordHash;
      return ok(res, 'Session valid', { user: mergedUser });
    }
    return ok(res, 'Session valid', { user: req.user });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/me/profile', verifyJWT, async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const liveAccount = findOfflineAccount(req.user._id, req.user.email);
      const mergedUser = liveAccount ? { ...req.user, ...liveAccount } : { ...req.user };
      delete mergedUser.passwordHash;
      const franchise = mergedUser.franchiseId ? getOfflineFranchiseById(mergedUser.franchiseId) : null;
      return ok(res, 'Profile loaded', { user: mergedUser, franchise, notifications: [] });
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
    const { updates, error } = buildSanitizedProfileUpdates(req.body || {}, req.user?.role);
    if (error) return fail(res, error, 400);

    if (mongoose.connection.readyState !== 1) {
      const account = findOfflineAccount(req.user._id, req.user.email);
      if (!account) {
        const merged = { ...req.user, ...updates, updatedAt: new Date().toISOString() };
        delete merged.passwordHash;
        return ok(res, 'Profile updated successfully', { user: merged });
      }
      if (updates.email && updates.email !== account.email) {
        const duplicate = [...DEMO_USERS, ...OFFLINE_REGISTERED_USERS].some(
          (u) => String(u._id) !== String(account._id) && u.email === updates.email
        );
        if (duplicate) return fail(res, 'That email address is already registered to another account.', 409);
      }
      Object.assign(account, updates, { updatedAt: new Date().toISOString() });
      const safeUser = { ...account };
      delete safeUser.passwordHash;
      if (safeUser.role === 'technician') {
        emitRealtimeEvent({
          event: 'technician:updated',
          data: safeUser,
          userIds: [safeUser._id],
          franchiseIds: safeUser.franchiseId ? [safeUser.franchiseId?._id || safeUser.franchiseId] : [],
          roles: ['admin', 'service_sup'],
        });
      }
      return ok(res, 'Profile updated successfully', { user: safeUser });
    }

    if (updates.email && updates.email !== req.user.email) {
      const existingEmail = await User.findOne({ email: updates.email, _id: { $ne: req.user._id } });
      if (existingEmail) return fail(res, 'That email address is already registered to another account.', 409);
    }
    if (updates.phone && updates.phone !== req.user.phone) {
      const existingPhone = await User.findOne({ phone: updates.phone, _id: { $ne: req.user._id } });
      if (existingPhone) return fail(res, 'That mobile number is already registered to another account.', 409);
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-passwordHash');
    if (updated?.role === 'technician') {
      emitRealtimeEvent({
        event: 'technician:updated',
        data: updated,
        userIds: [updated._id],
        franchiseIds: updated.franchiseId ? [updated.franchiseId] : [],
        roles: ['admin', 'service_sup'],
      });
    }
    return ok(res, 'Profile updated successfully', { user: updated });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/me/password', verifyJWT, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword) {
      return fail(res, 'Current password and new password are required.', 400);
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      return fail(res, 'New password must be at least 8 characters and include both letters and numbers.', 400);
    }
    if (newPassword === currentPassword) {
      return fail(res, 'New password must be different from your current password.', 400);
    }

    if (mongoose.connection.readyState !== 1) {
      const registered = OFFLINE_REGISTERED_USERS.find((u) => String(u._id) === String(req.user._id));
      if (registered) {
        const { valid } = await verifyPassword(currentPassword, registered.passwordHash);
        if (!valid) return fail(res, 'Current password is incorrect.', 400);
        registered.passwordHash = await hashPassword(newPassword);
        registered.passwordUpdatedAt = new Date().toISOString();
        return ok(res, 'Password updated successfully.');
      }

      const demo = DEMO_USERS.find((u) => String(u._id) === String(req.user._id));
      if (demo) {
        const existingHash = DEMO_PASSWORD_HASHES.get(demo._id);
        const valid = existingHash
          ? (await verifyPassword(currentPassword, existingHash)).valid
          : currentPassword === 'Password@123';
        if (!valid) return fail(res, 'Current password is incorrect.', 400);
        const hashed = await hashPassword(newPassword);
        DEMO_PASSWORD_HASHES.set(demo._id, hashed);
        demo.passwordUpdatedAt = new Date().toISOString();
        return ok(res, 'Password updated successfully.');
      }
      return fail(res, 'Account not found.', 404);
    }

    const user = await User.findById(req.user._id);
    if (!user) return fail(res, 'Account not found.', 404);
    const { valid } = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) return fail(res, 'Current password is incorrect.', 400);

    user.passwordHash = await hashPassword(newPassword);
    user.passwordUpdatedAt = new Date();
    await user.save();
    notify({
      userId: user._id,
      title: 'Password Changed',
      body: 'Your FIC CCCP account password was updated. Contact support immediately if this was not you.',
      category: 'security',
      subCategory: 'password_changed',
      priority: 'urgent',
      isCritical: true,
      eventKey: 'auth.password_changed',
      link: user.role === 'customer' ? '/account' : '/',
      mobileScreen: 'Profile',
      entityType: 'user',
      entityId: user._id,
    }).catch(() => { });
    return ok(res, 'Password updated successfully.');
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/check-availability', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const rawPhone = String(req.body?.phone || '').replace(/\D/g, '');
    const normalizedPhone = rawPhone.length > 10 ? rawPhone.slice(-10) : rawPhone;

    if (mongoose.connection.readyState !== 1) {
      const allOffline = [...DEMO_USERS, ...OFFLINE_REGISTERED_USERS];
      const emailExists = Boolean(email && allOffline.some((u) => String(u.email || '').toLowerCase() === email));
      const phoneExists = Boolean(
        normalizedPhone &&
        allOffline.some((u) => String(u.phone || '').replace(/\D/g, '').slice(-10) === normalizedPhone)
      );
      return res.json({
        success: true,
        data: { emailExists, phoneExists },
      });
    }

    const [emailUser, phoneUser] = await Promise.all([
      email ? User.findOne({ email }).select('_id').lean() : null,
      normalizedPhone
        ? User.findOne({
          $or: [
            { phone: normalizedPhone },
            { phone: `+91${normalizedPhone}` },
            { phone: `91${normalizedPhone}` },
          ],
        })
          .select('_id')
          .lean()
        : null,
    ]);

    return res.json({
      success: true,
      data: {
        emailExists: Boolean(emailUser),
        phoneExists: Boolean(phoneUser),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Availability check failed' });
  }
});

export default router;
