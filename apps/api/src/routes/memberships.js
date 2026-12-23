import express from 'express';
import crypto from 'crypto';
import { verifyJWT, authorizeRoles, ok, fail } from '../middleware/auth.js';
import { MembershipPlan, Membership, MembershipBooking, MembershipRedemption } from '../models/Membership.js';
import { Vehicle } from '../models/Vehicle.js';
import { Franchise } from '../models/Franchise.js';
import { User } from '../models/User.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import { notify } from '../services/notificationService.js';

const router = express.Router();

const DEFAULT_PLANS = [
  {
    name: 'Basic',
    description: 'Essential exterior car wash care for daily drivers.',
    price: 499,
    duration: 1,
    durationUnit: 'months',
    benefits: ['3 Exterior Car Washes'],
    serviceCredits: { exteriorWash: 3, interiorCleaning: 0 },
    eligibleServices: ['Exterior Car Wash', 'Foam Wash'],
    priorityBooking: false,
    termsAndConditions: 'Valid for 1 month on the registered vehicle across all participating CCCP hubs.',
    isActive: true,
  },
  {
    name: 'Premium',
    description: 'Balanced exterior and interior detailing with priority slots.',
    price: 999,
    duration: 3,
    durationUnit: 'months',
    benefits: ['6 Exterior Car Washes', '2 Interior Cleaning Sessions', 'Priority Booking'],
    serviceCredits: { exteriorWash: 6, interiorCleaning: 2 },
    eligibleServices: ['Exterior Car Wash', 'Foam Wash', 'Interior Cleaning', 'Interior Vacuuming'],
    priorityBooking: true,
    termsAndConditions: 'Valid for 3 months on the registered vehicle. Includes priority booking.',
    isActive: true,
  },
  {
    name: 'Annual',
    description: 'Year-round complete wash and interior care.',
    price: 2999,
    duration: 12,
    durationUnit: 'months',
    benefits: ['24 Exterior Car Washes', '6 Interior Cleaning Sessions', 'Priority Booking'],
    serviceCredits: { exteriorWash: 24, interiorCleaning: 6 },
    eligibleServices: ['Exterior Car Wash', 'Foam Wash', 'Interior Cleaning', 'Interior Vacuuming'],
    priorityBooking: true,
    termsAndConditions: 'Valid for 12 months on the registered vehicle. Includes priority booking.',
    isActive: true,
  },
];

async function ensureDefaultPlans() {
  const count = await MembershipPlan.countDocuments();
  if (count === 0) {
    await MembershipPlan.insertMany(DEFAULT_PLANS);
  }
}

function addDuration(date, duration, unit = 'months') {
  const d = new Date(date);
  if (unit === 'days') d.setDate(d.getDate() + duration);
  else if (unit === 'years') d.setFullYear(d.getFullYear() + duration);
  else d.setMonth(d.getMonth() + duration);
  return d;
}

// ==========================================
// 1. MEMBERSHIP PLANS (Public & Admin)
// ==========================================
router.get('/membership-plans', async (_req, res) => {
  try {
    await ensureDefaultPlans();
    const plans = await MembershipPlan.find({ isActive: true }).sort({ price: 1 }).lean();
    return ok(res, 'Membership plans', plans);
  } catch (err) {
    return fail(res, err.message || 'Failed to load membership plans', 500);
  }
});

router.get('/membership-plans/:id', async (req, res) => {
  try {
    const plan = await MembershipPlan.findById(req.params.id).lean();
    if (!plan) return fail(res, 'Membership plan not found', 404);
    return ok(res, 'Membership plan', plan);
  } catch (err) {
    return fail(res, err.message || 'Failed to load plan', 500);
  }
});

router.get('/admin/membership-plans', verifyJWT, authorizeRoles('admin', 'service_sup'), async (_req, res) => {
  try {
    await ensureDefaultPlans();
    const plans = await MembershipPlan.find().sort({ price: 1 }).lean();
    return ok(res, 'All membership plans', plans);
  } catch (err) {
    return fail(res, err.message || 'Failed to load plans', 500);
  }
});

function pickPlanFields(body = {}) {
  const allowed = ['name', 'description', 'price', 'duration', 'durationUnit', 'benefits', 'serviceCredits', 'eligibleServices', 'priorityBooking', 'termsAndConditions', 'isActive'];
  const out = {};
  for (const key of allowed) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  return out;
}

router.post('/admin/membership-plans', verifyJWT, authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const plan = await MembershipPlan.create(pickPlanFields(req.body));
    emitRealtimeEvent({ event: 'membership_plan:updated', data: plan, isPublic: true });
    return ok(res, 'Membership plan created', plan, 201);
  } catch (err) {
    return fail(res, err.message || 'Failed to create plan', 400);
  }
});

router.put('/admin/membership-plans/:id', verifyJWT, authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const plan = await MembershipPlan.findByIdAndUpdate(req.params.id, pickPlanFields(req.body), { new: true });
    if (!plan) return fail(res, 'Membership plan not found', 404);
    emitRealtimeEvent({ event: 'membership_plan:updated', data: plan, isPublic: true });
    return ok(res, 'Membership plan updated', plan);
  } catch (err) {
    return fail(res, err.message || 'Failed to update plan', 400);
  }
});

router.patch('/admin/membership-plans/:id/status', verifyJWT, authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const plan = await MembershipPlan.findById(req.params.id);
    if (!plan) return fail(res, 'Membership plan not found', 404);
    plan.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !plan.isActive;
    await plan.save();
    emitRealtimeEvent({ event: 'membership_plan:updated', data: plan, isPublic: true });
    return ok(res, 'Plan status updated', plan);
  } catch (err) {
    return fail(res, err.message || 'Failed to update status', 400);
  }
});

// ==========================================
// 2. CUSTOMER MEMBERSHIPS
// ==========================================
router.post('/memberships/purchase', verifyJWT, authorizeRoles('customer'), async (req, res) => {
  try {
    const { planId, vehicleId, paymentTransactionId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!planId) return fail(res, 'planId is required', 400);

    if (process.env.RAZORPAY_KEY_SECRET) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return fail(res, 'Verified payment gateway signature is required to activate membership', 400);
      }
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');
      const expectedBuf = Buffer.from(expectedSig, 'hex');
      const receivedBuf = Buffer.from(String(razorpay_signature), 'hex');
      if (expectedBuf.length !== receivedBuf.length || !crypto.timingSafeEqual(expectedBuf, receivedBuf)) {
        return fail(res, 'Invalid payment signature', 400);
      }
    } else if (process.env.NODE_ENV === 'production') {
      return fail(res, 'Payment gateway verification is not configured on the server', 503);
    }

    const effectiveTxnId = razorpay_payment_id || paymentTransactionId;
    if (effectiveTxnId) {
      const existing = await Membership.findOne({ paymentTransactionId: effectiveTxnId }).lean();
      if (existing) {
        if (String(existing.customerId) !== String(req.user._id)) {
          return fail(res, 'Payment reference is already associated with another account', 409);
        }
        return ok(res, 'Membership already activated for this transaction', existing);
      }
    }

    const plan = await MembershipPlan.findById(planId).lean();
    if (!plan || !plan.isActive) return fail(res, 'Selected membership plan is unavailable', 404);

    let vehicleSnapshot = {};
    if (vehicleId) {
      const v = await Vehicle.findOne({ _id: vehicleId, ownerId: req.user._id }).lean();
      if (v) {
        vehicleSnapshot = {
          brand: v.make || v.brand || '',
          model: v.model || '',
          regNumber: v.registrationNumber || v.regNumber || '',
          fuelType: v.fuelType || '',
        };
      }
    }

    const now = new Date();
    const expiryDate = addDuration(now, plan.duration, plan.durationUnit);
    const membershipId = `MEM-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const qrTokenReference = crypto.randomBytes(16).toString('hex');

    const totalCredits = {
      exteriorWash: plan.serviceCredits?.exteriorWash || 0,
      interiorCleaning: plan.serviceCredits?.interiorCleaning || 0,
    };

    const created = await Membership.create({
      membershipId,
      customerId: req.user._id,
      planId: plan._id,
      planSnapshot: {
        name: plan.name,
        price: plan.price,
        duration: plan.duration,
        durationUnit: plan.durationUnit,
        benefits: plan.benefits,
        priorityBooking: plan.priorityBooking,
      },
      vehicleId: vehicleId || null,
      vehicleSnapshot,
      purchaseDate: now,
      activationDate: now,
      expiryDate,
      totalCredits,
      usedCredits: { exteriorWash: 0, interiorCleaning: 0 },
      reservedCredits: { exteriorWash: 0, interiorCleaning: 0 },
      remainingCredits: { ...totalCredits },
      paymentTransactionId: paymentTransactionId || `TXN-${Date.now().toString(36).toUpperCase()}`,
      qrTokenReference,
      status: 'Active',
    });

    emitRealtimeEvent({
      event: 'membership:updated',
      data: created,
      userIds: [req.user._id],
      roles: ['admin', 'service_sup'],
    });
    notify({
      userId: req.user._id,
      title: 'Membership Activated',
      body: `Your ${created.planSnapshot?.name || 'care'} membership (${created.membershipId}) is active until ${new Date(created.expiryDate).toLocaleDateString('en-IN')}.`,
      category: 'membership',
      subCategory: 'membership_activated',
      priority: 'high',
      eventKey: 'membership.purchased',
      link: '/account/memberships',
      mobileScreen: 'Memberships',
      entityType: 'membership',
      entityId: created._id,
    }).catch(() => {});
    return ok(res, 'Membership activated', created, 201);
  } catch (err) {
    return fail(res, err.message || 'Failed to purchase membership', 500);
  }
});

router.get('/memberships/my-memberships', verifyJWT, authorizeRoles('customer'), async (req, res) => {
  try {
    const list = await Membership.find({ customerId: req.user._id }).sort({ createdAt: -1 }).lean();
    return ok(res, 'My memberships', list);
  } catch (err) {
    return fail(res, err.message || 'Failed to load memberships', 500);
  }
});

router.get('/memberships/:id', verifyJWT, authorizeRoles('customer', 'franchise_owner', 'service_sup', 'admin'), async (req, res) => {
  try {
    const mem = await Membership.findById(req.params.id).populate('customerId', 'name email mobile').lean();
    if (!mem) return fail(res, 'Membership not found', 404);
    if (req.user.role === 'customer' && String(mem.customerId?._id || mem.customerId) !== String(req.user._id)) {
      return fail(res, 'Unauthorized', 403);
    }
    if (req.user.role === 'franchise_owner') {
      const hasBookingAtFranchise = req.user.franchiseId
        ? await MembershipBooking.exists({ membershipId: mem._id, franchiseId: req.user.franchiseId })
        : null;
      if (!hasBookingAtFranchise) {
        return fail(res, 'Forbidden: Membership is not linked to your franchise', 403);
      }
    }
    return ok(res, 'Membership details', mem);
  } catch (err) {
    return fail(res, err.message || 'Failed to load membership', 500);
  }
});

router.get('/memberships/:id/history', verifyJWT, authorizeRoles('customer', 'franchise_owner', 'service_sup', 'admin'), async (req, res) => {
  try {
    const mem = await Membership.findById(req.params.id).lean();
    if (!mem) return fail(res, 'Membership not found', 404);
    if (req.user.role === 'customer' && String(mem.customerId) !== String(req.user._id)) {
      return fail(res, 'Unauthorized', 403);
    }
    const redFilter = { membershipId: mem._id };
    if (req.user.role === 'franchise_owner') {
      if (!req.user.franchiseId) return fail(res, 'Forbidden: No franchise linked to this account', 403);
      redFilter.franchiseId = req.user.franchiseId;
    }
    const redemptions = await MembershipRedemption.find(redFilter)
      .populate('franchiseId', 'workshopName city')
      .sort({ approvedAt: -1 })
      .lean();
    return ok(res, 'Membership history', redemptions);
  } catch (err) {
    return fail(res, err.message || 'Failed to load history', 500);
  }
});

// ==========================================
// 3. VERIFICATION (Franchise & Supervisor)
// ==========================================
router.post('/memberships/verify', verifyJWT, authorizeRoles('franchise_owner', 'service_sup', 'admin'), async (req, res) => {
  try {
    const { query } = req.body || {};
    if (!query) return fail(res, 'Membership ID, QR token, or mobile number is required', 400);
    const q = String(query).trim();

    let mem = await Membership.findOne({ $or: [{ membershipId: q }, { qrTokenReference: q }] })
      .populate('customerId', 'name mobile email')
      .lean();

    if (!mem) {
      const user = await User.findOne({ mobile: q }).lean();
      if (user) {
        mem = await Membership.findOne({ customerId: user._id, status: 'Active' })
          .populate('customerId', 'name mobile email')
          .lean();
      }
    }

    if (!mem) return fail(res, 'No matching membership found', 404);
    return ok(res, 'Membership verified', mem);
  } catch (err) {
    return fail(res, err.message || 'Verification failed', 500);
  }
});

// ==========================================
// 4. MEMBERSHIP BOOKINGS & WORKFLOW
// ==========================================
router.post('/membership-bookings', verifyJWT, authorizeRoles('customer', 'franchise_owner'), async (req, res) => {
  try {
    const { membershipId, serviceId = '', serviceName, franchiseId, scheduledDate = '', creditCategory = 'exteriorWash' } = req.body || {};
    if (!['exteriorWash', 'interiorCleaning'].includes(creditCategory)) {
      return fail(res, 'Invalid credit category', 400);
    }
    const effectiveFranchiseId = req.user.role === 'franchise_owner'
      ? req.user.franchiseId
      : franchiseId;
    if (!effectiveFranchiseId) {
      return fail(res, 'A valid franchiseId is required for membership bookings', 400);
    }

    const mem = await Membership.findOneAndUpdate(
      {
        _id: membershipId,
        ...(req.user.role === 'customer' ? { customerId: req.user._id } : {}),
        status: 'Active',
        expiryDate: { $gte: new Date() },
        $expr: {
          $gte: [
            {
              $subtract: [
                { $ifNull: [`$remainingCredits.${creditCategory}`, 0] },
                { $ifNull: [`$reservedCredits.${creditCategory}`, 0] },
              ],
            },
            1,
          ],
        },
      },
      { $inc: { [`reservedCredits.${creditCategory}`]: 1 } },
      { new: true }
    );
    if (!mem) {
      const exists = await Membership.findById(membershipId).select('customerId status expiryDate').lean();
      if (!exists) return fail(res, 'Membership not found', 404);
      if (req.user.role === 'customer' && String(exists.customerId) !== String(req.user._id)) {
        return fail(res, 'You are not authorized to book using this membership', 403);
      }
      if (exists.status !== 'Active' || new Date(exists.expiryDate) < new Date()) {
        return fail(res, 'Membership is not active or has expired', 400);
      }
      return fail(res, `Insufficient ${creditCategory} credits`, 400);
    }

    const booking = await MembershipBooking.create({
      bookingId: `MBK-${Date.now().toString(36).toUpperCase()}`,
      membershipId: mem._id,
      customerId: mem.customerId,
      vehicleId: mem.vehicleId,
      serviceId,
      serviceName: serviceName || (creditCategory === 'interiorCleaning' ? 'Interior Cleaning' : 'Exterior Car Wash'),
      franchiseId: effectiveFranchiseId,
      creditCategory,
      creditsRequired: 1,
      scheduledDate,
      bookingStatus: 'Pending',
    });

    if (franchiseId) {
      const fr = await Franchise.findById(franchiseId).select('ownerId').lean().catch(() => null);
      if (fr?.ownerId) {
        notify({
          userId: fr.ownerId,
          franchiseId,
          title: `New Membership Booking (${booking.bookingId})`,
          body: `${booking.serviceName} booked under membership ${mem.membershipId}.`,
          category: 'membership',
          subCategory: 'membership_booking_created',
          priority: 'high',
          eventKey: 'membership.booking_created',
          link: '/franchise-portal/bookings',
          mobileScreen: 'Bookings',
          entityType: 'membership_booking',
          entityId: booking._id,
        }).catch(() => {});
      }
    }
    notify({
      userId: booking.customerId,
      franchiseId: franchiseId || null,
      title: `Membership Wash Booked (${booking.bookingId})`,
      body: `${booking.serviceName} scheduled using 1 credit from ${mem.membershipId}.`,
      category: 'membership',
      subCategory: 'membership_booking_confirmed',
      priority: 'normal',
      eventKey: 'membership.booking_confirmed',
      link: '/account/memberships',
      mobileScreen: 'Memberships',
      entityType: 'membership_booking',
      entityId: booking._id,
    }).catch(() => {});

    return ok(res, 'Membership booking created', booking, 201);
  } catch (err) {
    return fail(res, err.message || 'Failed to create membership booking', 500);
  }
});

router.get('/membership-bookings/my-bookings', verifyJWT, authorizeRoles('customer'), async (req, res) => {
  try {
    const rows = await MembershipBooking.find({ customerId: req.user._id })
      .populate('franchiseId', 'workshopName city')
      .sort({ createdAt: -1 })
      .lean();
    return ok(res, 'My membership bookings', rows);
  } catch (err) {
    return fail(res, err.message || 'Failed to load bookings', 500);
  }
});

router.get('/franchise/membership-bookings', verifyJWT, authorizeRoles('franchise_owner'), async (req, res) => {
  try {
    const franchise = await Franchise.findOne({ ownerId: req.user._id }).lean();
    if (!franchise) return fail(res, 'Franchise not found', 404);
    const rows = await MembershipBooking.find({ franchiseId: franchise._id })
      .populate('customerId', 'name mobile')
      .populate('technicianId', 'name mobile')
      .populate('membershipId', 'membershipId planSnapshot remainingCredits status')
      .sort({ createdAt: -1 })
      .lean();
    return ok(res, 'Franchise membership bookings', rows);
  } catch (err) {
    return fail(res, err.message || 'Failed to load franchise bookings', 500);
  }
});

router.get('/supervisor/membership-bookings', verifyJWT, authorizeRoles('service_sup', 'admin'), async (_req, res) => {
  try {
    const rows = await MembershipBooking.find()
      .populate('customerId', 'name mobile')
      .populate('franchiseId', 'workshopName city')
      .populate('technicianId', 'name mobile')
      .populate('membershipId', 'membershipId planSnapshot remainingCredits status')
      .sort({ createdAt: -1 })
      .lean();
    return ok(res, 'Supervisor membership bookings', rows);
  } catch (err) {
    return fail(res, err.message || 'Failed to load supervisor bookings', 500);
  }
});

router.get('/technician/membership-jobs', verifyJWT, authorizeRoles('technician'), async (req, res) => {
  try {
    const rows = await MembershipBooking.find({ technicianId: req.user._id })
      .populate('customerId', 'name mobile')
      .populate('franchiseId', 'workshopName city')
      .populate('membershipId', 'membershipId planSnapshot')
      .sort({ createdAt: -1 })
      .lean();
    return ok(res, 'Technician membership jobs', rows);
  } catch (err) {
    return fail(res, err.message || 'Failed to load jobs', 500);
  }
});

router.post('/membership-bookings/:id/assign-technician', verifyJWT, authorizeRoles('franchise_owner', 'service_sup', 'admin'), async (req, res) => {
  try {
    const booking = await MembershipBooking.findById(req.params.id);
    if (!booking) return fail(res, 'Booking not found', 404);
    if (req.user.role === 'franchise_owner' && (!req.user.franchiseId || String(booking.franchiseId) !== String(req.user.franchiseId))) {
      return fail(res, 'Forbidden: Booking belongs to another franchise', 403);
    }
    if (!req.body?.technicianId) {
      return fail(res, 'technicianId is required', 400);
    }
    const tech = await User.findById(req.body.technicianId).select('role franchiseId isActive accountStatus');
    if (!tech || tech.role !== 'technician') {
      return fail(res, 'Selected technician account not found', 404);
    }
    if (!tech.isActive || tech.accountStatus === 'suspended' || tech.accountStatus === 'dismissed') {
      return fail(res, 'Cannot assign job to an inactive or suspended technician', 400);
    }
    if (
      req.user.role === 'franchise_owner' &&
      (!tech.franchiseId || !booking.franchiseId || String(tech.franchiseId) !== String(booking.franchiseId))
    ) {
      return fail(res, 'Forbidden: Technician belongs to a different franchise', 403);
    }
    booking.technicianId = tech._id;
    booking.bookingStatus = 'Assigned';
    await booking.save();
    if (booking.technicianId) {
      notify({
        userId: booking.technicianId,
        franchiseId: booking.franchiseId || null,
        title: `Membership Job Assigned (${booking.bookingId})`,
        body: `You have been assigned ${booking.serviceName}.`,
        category: 'service',
        subCategory: 'membership_job_assigned',
        priority: 'high',
        eventKey: 'membership.technician_assigned',
        link: '/technician-portal/jobs',
        mobileScreen: 'Jobs',
        entityType: 'membership_booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    return ok(res, 'Technician assigned', booking);
  } catch (err) {
    return fail(res, err.message || 'Failed to assign technician', 500);
  }
});

router.post('/membership-bookings/:id/submit-completion', verifyJWT, authorizeRoles('technician', 'franchise_owner'), async (req, res) => {
  try {
    const booking = await MembershipBooking.findById(req.params.id);
    if (!booking) return fail(res, 'Booking not found', 404);
    if (req.user.role === 'technician' && String(booking.technicianId) !== String(req.user._id)) {
      return fail(res, 'Forbidden: Job is not assigned to you', 403);
    }
    if (req.user.role === 'franchise_owner' && (!req.user.franchiseId || String(booking.franchiseId) !== String(req.user.franchiseId))) {
      return fail(res, 'Forbidden: Booking belongs to another franchise', 403);
    }
    booking.completionEvidence = {
      notes: req.body.notes || '',
      photos: Array.isArray(req.body.photos) ? req.body.photos : [],
      submittedAt: new Date(),
    };
    booking.bookingStatus = 'Pending Supervisor Approval';
    await booking.save();
    notify({
      targetRole: 'service_sup',
      franchiseId: booking.franchiseId || null,
      title: `Membership QC Pending (${booking.bookingId})`,
      body: `${booking.serviceName} completion submitted for supervisor approval.`,
      category: 'approval',
      subCategory: 'membership_qc_pending',
      priority: 'high',
      eventKey: 'membership.qc_pending',
      link: '/admin-portal/memberships',
      mobileScreen: 'Approvals',
      entityType: 'membership_booking',
      entityId: booking._id,
    }).catch(() => {});
    return ok(res, 'Completion submitted for supervisor approval', booking);
  } catch (err) {
    return fail(res, err.message || 'Failed to submit completion', 500);
  }
});

router.post('/membership-bookings/:id/approve', verifyJWT, authorizeRoles('service_sup', 'admin'), async (req, res) => {
  try {
    const booking = await MembershipBooking.findById(req.params.id);
    if (!booking) return fail(res, 'Booking not found', 404);
    if (booking.bookingStatus === 'Completed') return fail(res, 'Already approved and redeemed', 409);

    const existingRedemption = await MembershipRedemption.findOne({ bookingId: booking._id }).lean();
    if (existingRedemption) return fail(res, 'Credit already deducted for this booking', 409);

    const mem = await Membership.findById(booking.membershipId);
    if (!mem) return fail(res, 'Membership not found', 404);

    const cat = booking.creditCategory;
    const prevBal = mem.remainingCredits?.[cat] || 0;
    const newBal = Math.max(0, prevBal - booking.creditsRequired);

    mem.remainingCredits[cat] = newBal;
    mem.usedCredits[cat] = (mem.usedCredits?.[cat] || 0) + booking.creditsRequired;
    mem.reservedCredits[cat] = Math.max(0, (mem.reservedCredits?.[cat] || 0) - booking.creditsRequired);
    if ((mem.remainingCredits.exteriorWash || 0) + (mem.remainingCredits.interiorCleaning || 0) === 0) {
      mem.status = 'Exhausted';
    }
    await mem.save();

    await MembershipRedemption.create({
      redemptionId: `RED-${Date.now().toString(36).toUpperCase()}`,
      membershipId: mem._id,
      bookingId: booking._id,
      customerId: booking.customerId,
      franchiseId: booking.franchiseId,
      technicianId: booking.technicianId,
      supervisorId: req.user._id,
      serviceId: booking.serviceId,
      creditCategory: cat,
      creditsDeducted: booking.creditsRequired,
      previousBalance: prevBal,
      newBalance: newBal,
    });

    booking.bookingStatus = 'Completed';
    booking.supervisorApproval = { status: 'Approved', reviewedBy: req.user._id, reviewedAt: new Date(), reason: '' };
    await booking.save();

    emitRealtimeEvent({
      event: 'membership:updated',
      data: mem,
      userIds: [booking.customerId],
      franchiseIds: [booking.franchiseId],
      roles: ['admin', 'service_sup'],
    });
    notify({
      userId: booking.customerId,
      franchiseId: booking.franchiseId || null,
      title: `Membership Service Approved (${booking.bookingId})`,
      body: `${booking.serviceName} is completed and 1 credit was redeemed. Remaining balance updated.`,
      category: 'membership',
      subCategory: 'membership_redeemed',
      priority: 'high',
      eventKey: 'membership.approved',
      link: '/account/memberships',
      mobileScreen: 'Memberships',
      entityType: 'membership_booking',
      entityId: booking._id,
    }).catch(() => {});
    if (booking.technicianId) {
      notify({
        userId: booking.technicianId,
        franchiseId: booking.franchiseId || null,
        title: `Membership Job Approved (${booking.bookingId})`,
        body: `Supervisor approved your completion for ${booking.serviceName}.`,
        category: 'service',
        subCategory: 'membership_job_approved',
        priority: 'normal',
        eventKey: 'membership.job_approved',
        link: '/technician-portal/jobs',
        mobileScreen: 'Jobs',
        entityType: 'membership_booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    return ok(res, 'Completion approved and 1 credit deducted', booking);
  } catch (err) {
    return fail(res, err.message || 'Failed to approve completion', 500);
  }
});

// ==========================================
// 5. ADMIN MEMBERSHIPS & REPORTS
// ==========================================
router.get('/admin/memberships', verifyJWT, authorizeRoles('admin', 'service_sup'), async (_req, res) => {
  try {
    const list = await Membership.find()
      .populate('customerId', 'name mobile email')
      .sort({ createdAt: -1 })
      .lean();
    return ok(res, 'All memberships', list);
  } catch (err) {
    return fail(res, err.message || 'Failed to load memberships', 500);
  }
});

router.get('/admin/membership-redemptions', verifyJWT, authorizeRoles('admin', 'service_sup'), async (_req, res) => {
  try {
    const list = await MembershipRedemption.find()
      .populate('customerId', 'name mobile')
      .populate('franchiseId', 'workshopName city')
      .populate('membershipId', 'membershipId planSnapshot')
      .sort({ approvedAt: -1 })
      .lean();
    return ok(res, 'Membership redemptions', list);
  } catch (err) {
    return fail(res, err.message || 'Failed to load redemptions', 500);
  }
});

router.patch('/admin/memberships/:id/status', verifyJWT, authorizeRoles('admin'), async (req, res) => {
  try {
    const allowedStatuses = ['Active', 'Expired', 'Suspended', 'Cancelled', 'Exhausted'];
    if (req.body.status && !allowedStatuses.includes(req.body.status)) {
      return fail(res, 'Invalid membership status', 400);
    }
    const mem = await Membership.findById(req.params.id);
    if (!mem) return fail(res, 'Membership not found', 404);
    mem.status = req.body.status || mem.status;
    mem.statusReason = String(req.body.reason || '').trim().slice(0, 300);
    await mem.save();
    emitRealtimeEvent({
      event: 'membership:updated',
      data: mem,
      userIds: [mem.customerId],
      roles: ['admin', 'service_sup'],
    });
    notify({
      userId: mem.customerId,
      title: `Membership Status: ${mem.status}`,
      body: `Your membership ${mem.membershipId} is now ${mem.status}.${mem.statusReason ? ` Note: ${mem.statusReason}` : ''}`,
      category: 'membership',
      subCategory: 'membership_status_changed',
      priority: 'high',
      isCritical: ['Suspended', 'Cancelled'].includes(mem.status),
      eventKey: 'membership.status_changed',
      link: '/account/memberships',
      mobileScreen: 'Memberships',
      entityType: 'membership',
      entityId: mem._id,
    }).catch(() => {});
    return ok(res, 'Membership status updated', mem);
  } catch (err) {
    return fail(res, err.message || 'Failed to update membership status', 500);
  }
});

export default router;
