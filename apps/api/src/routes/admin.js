import express from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Franchise } from '../models/Franchise.js';
import { Pincode } from '../models/Pincode.js';
import { ServiceCatalog } from '../models/ServiceCatalog.js';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { InsuranceLead } from '../models/InsuranceLead.js';
import { PaymentAndRoyalty } from '../models/PaymentAndRoyalty.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { ReferralRewardLedger } from '../models/ReferralRewardLedger.js';
import { SupervisorReport } from '../models/SupervisorReport.js';
import { StoreOrder } from '../models/StoreOrder.js';
import { AuditLog } from '../models/SupportAndAudit.js';
import { MasterPaymentLedger } from '../models/MasterPaymentLedger.js';
import { ok, fail, verifyJWT, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();
router.use(verifyJWT);

// Dashboard KPIs
router.get('/dashboard-stats', authorizeRoles('admin'), async (req, res) => {
  try {
    const [activeFranchises, completedServices, policiesIssued, payments, openEscalations, pendingKycs, pendingPayouts] = await Promise.all([
      Franchise.countDocuments({ kycStatus: 'verified' }),
      ServiceBooking.countDocuments({ status: { $in: ['completed', 'delivered'] } }),
      InsuranceLead.countDocuments({ status: 'policy_issued' }),
      PaymentAndRoyalty.find({ paymentStatus: 'paid' }),
      SupervisorReport.countDocuments({ status: 'open' }),
      Franchise.countDocuments({ kycStatus: 'pending' }),
      ReferralRewardLedger.countDocuments({ payoutStatus: 'approved_pending_payout' }),
    ]);

    const grossRevenue = payments.reduce((sum, p) => sum + (p.royaltyBreakdown?.grossAmount || p.amount || 0), 0);
    const totalRoyalty = payments.reduce((sum, p) => sum + (p.royaltyBreakdown?.companyRoyalty || 0), 0);

    return ok(res, 'Admin stats fetched', {
      activeFranchises,
      completedServices,
      policiesIssued,
      grossRevenue,
      totalRoyalty,
      openEscalations,
      pendingKycs,
      pendingPayouts,
    });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Franchises list & KYC Sanction
router.get('/franchises', authorizeRoles('admin'), async (req, res) => {
  try {
    const franchises = await Franchise.find().populate('ownerId', 'name phone email').sort({ createdAt: -1 });
    return ok(res, 'Franchises fetched', franchises);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/franchises/:id/kyc', authorizeRoles('admin'), async (req, res) => {
  try {
    const { kycStatus, rejectionReason, approvedPincodes, authorizedServices, supportedModes, royaltyRule } = req.body;
    const franchise = await Franchise.findById(req.params.id);
    if (!franchise) return fail(res, 'Franchise not found', 404);

    franchise.kycStatus = kycStatus || franchise.kycStatus;
    if (rejectionReason !== undefined) franchise.rejectionReason = rejectionReason;
    if (Array.isArray(approvedPincodes)) franchise.approvedPincodes = approvedPincodes;
    if (Array.isArray(authorizedServices)) franchise.authorizedServices = authorizedServices;
    if (Array.isArray(supportedModes)) franchise.supportedModes = supportedModes;
    if (royaltyRule) franchise.royaltyRule = royaltyRule;

    if (kycStatus === 'verified' && !franchise.franchiseCode) {
      const count = await Franchise.countDocuments({ franchiseCode: { $exists: true, $ne: null } });
      franchise.franchiseCode = `FIC-FR-${String(count + 1).padStart(3, '0')}`;
    }

    await franchise.save();

    // Sync pincode mappings
    if (kycStatus === 'verified' && Array.isArray(approvedPincodes)) {
      for (const pin of approvedPincodes) {
        const pinDoc = await Pincode.findOne({ pincode: pin });
        if (pinDoc) {
          const exists = pinDoc.mappedFranchises.some((m) => String(m.franchiseId) === String(franchise._id));
          if (!exists) {
            pinDoc.mappedFranchises.push({
              franchiseId: franchise._id,
              authorizedCategories: franchise.authorizedServices,
              allowedModes: franchise.supportedModes,
            });
            await pinDoc.save();
          }
        }
      }
    }

    await AuditLog.create({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `FRANCHISE_KYC_${kycStatus.toUpperCase()}`,
      entityType: 'Franchise',
      entityId: franchise._id.toString(),
      details: `${franchise.garageName} updated to ${kycStatus}`,
    });

    return ok(res, 'Franchise KYC updated', franchise);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Pincodes CRUD
router.get('/pincodes', authorizeRoles('admin'), async (req, res) => {
  try {
    const pincodes = await Pincode.find().populate('mappedFranchises.franchiseId', 'garageName franchiseCode kycStatus').sort({ pincode: 1 });
    return ok(res, 'Pincodes fetched', pincodes);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/pincodes', authorizeRoles('admin'), async (req, res) => {
  try {
    const { state, district, city, pincode } = req.body;
    if (!state || !district || !city || !pincode) return fail(res, 'All fields required');
    const created = await Pincode.create({ state, district, city, pincode, isActive: true, mappedFranchises: [] });
    return ok(res, 'Pincode created', created, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Service Catalog CRUD
router.post('/catalog', authorizeRoles('admin'), async (req, res) => {
  try {
    const service = await ServiceCatalog.create(req.body);
    return ok(res, 'Service created', service, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/catalog/:id', authorizeRoles('admin'), async (req, res) => {
  try {
    const updated = await ServiceCatalog.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return fail(res, 'Service not found', 404);
    return ok(res, 'Service updated', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Staff & Technicians (Admin or Franchise Owner)
router.get('/staff', authorizeRoles('admin', 'franchise_owner', 'service_sup'), async (req, res) => {
  try {
    const filter = req.user.role === 'franchise_owner'
      ? { franchiseId: req.user.franchiseId, role: 'technician' }
      : { role: { $in: ['service_sup', 'insurance_sup', 'technician'] } };
    const staff = await User.find(filter).select('-passwordHash').populate('franchiseId', 'garageName franchiseCode').sort({ createdAt: -1 });
    return ok(res, 'Staff fetched', staff);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/staff', authorizeRoles('admin', 'franchise_owner'), async (req, res) => {
  try {
    const { name, phone, email, password, role, franchiseId, skills, payoutUpiId, assignedZone } = req.body;
    const targetRole = req.user.role === 'franchise_owner' ? 'technician' : role;
    const targetFranchiseId = req.user.role === 'franchise_owner' ? req.user.franchiseId : (franchiseId || null);

    const exists = await User.findOne({ $or: [{ phone }, { email: email.toLowerCase() }] });
    if (exists) return fail(res, 'Phone or email already exists', 409);

    const passwordHash = await bcrypt.hash(password || 'Password@123', 10);
    const created = await User.create({
      name,
      phone,
      email: email.toLowerCase(),
      passwordHash,
      role: targetRole,
      franchiseId: targetFranchiseId,
      recruitedBy: req.user.role === 'franchise_owner' ? 'franchise_owner' : 'admin',
      skills: skills || [],
      payoutUpiId: payoutUpiId || '',
      assignedZone: assignedZone || '',
      referralCode: `FIC-${targetRole.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
    });

    const safe = created.toObject();
    delete safe.passwordHash;
    return ok(res, 'Staff/Technician created', safe, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Settlements & Royalty
router.get('/settlements', authorizeRoles('admin', 'franchise_owner'), async (req, res) => {
  try {
    const filter = req.user.role === 'franchise_owner' ? { franchiseId: req.user.franchiseId } : {};
    const settlements = await PaymentAndRoyalty.find(filter)
      .populate('bookingId', 'bookingCode servicePackage status scheduledDate')
      .populate('franchiseId', 'garageName franchiseCode bankDetails')
      .sort({ createdAt: -1 });
    return ok(res, 'Settlements fetched', settlements);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/settlements/:id', authorizeRoles('admin'), async (req, res) => {
  try {
    const { settlementStatus, payoutRef } = req.body;
    const updated = await PaymentAndRoyalty.findByIdAndUpdate(
      req.params.id,
      { settlementStatus, payoutRef: payoutRef || `UTR-${Date.now()}`, settledAt: settlementStatus === 'settled' ? new Date() : undefined },
      { new: true }
    );
    return ok(res, 'Settlement updated', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Referral Config & Payouts
router.get('/settings/referral-config', authorizeRoles('admin', 'technician', 'insurance_sup'), async (req, res) => {
  try {
    let settings = await PlatformSettings.findOne({ singletonKey: 'global_config' });
    if (!settings) {
      settings = await PlatformSettings.create({ singletonKey: 'global_config' });
    }
    return ok(res, 'Referral config fetched', settings.techReferralConfig);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/settings/referral-config', authorizeRoles('admin', 'insurance_sup'), async (req, res) => {
  try {
    const { isEnabled, rewardMode, fixedAmount, tieredAmounts } = req.body;
    const settings = await PlatformSettings.findOneAndUpdate(
      { singletonKey: 'global_config' },
      {
        techReferralConfig: {
          isEnabled: isEnabled ?? true,
          rewardMode: rewardMode || 'fixed',
          fixedAmount: Number(fixedAmount) || 300,
          tieredAmounts: tieredAmounts || { comprehensive: 400, standaloneOd: 250, thirdParty: 150 },
          updatedBy: req.user._id,
          updatedAt: new Date(),
        },
      },
      { new: true, upsert: true }
    );
    return ok(res, 'Technician referral rate updated', settings.techReferralConfig);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/referral-payouts', authorizeRoles('admin'), async (req, res) => {
  try {
    const payouts = await ReferralRewardLedger.find()
      .populate('leadId', 'leadCode vehicleRegNo customerName policyDetails')
      .populate('technicianId', 'name phone payoutUpiId')
      .populate('franchiseId', 'garageName')
      .sort({ createdAt: -1 });
    return ok(res, 'Referral payouts fetched', payouts);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/referral-payouts/:id/pay', authorizeRoles('admin'), async (req, res) => {
  try {
    const { payoutRef } = req.body;
    const updated = await ReferralRewardLedger.findByIdAndUpdate(
      req.params.id,
      { payoutStatus: 'paid', payoutRef: payoutRef || `UPI-${Date.now()}`, paidAt: new Date() },
      { new: true }
    );
    return ok(res, 'Technician referral reward paid', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Customers list (Admin)
router.get('/customers', authorizeRoles('admin'), async (req, res) => {
  try {
    const customers = await User.find({ role: 'customer' }).select('-passwordHash').sort({ createdAt: -1 });
    return ok(res, 'Customers fetched', customers);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Supervisor Work Done & Reports (Admin)
router.get('/supervisor-work', authorizeRoles('admin'), async (req, res) => {
  try {
    const [qcBookings, escalations, insuranceLeads] = await Promise.all([
      ServiceBooking.find({ status: { $in: ['completed', 'rework_required', 'delivered'] } })
        .populate('franchiseId', 'garageName')
        .populate('assignedTechId', 'name')
        .sort({ updatedAt: -1 })
        .limit(20),
      SupervisorReport.find().populate('submittedBy', 'name').sort({ createdAt: -1 }).limit(20),
      InsuranceLead.find({ status: { $ne: 'new' } })
        .populate('assignedSupId', 'name')
        .sort({ updatedAt: -1 })
        .limit(20),
    ]);
    return ok(res, 'Supervisor work fetched', { qcBookings, escalations, insuranceLeads });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Audit Logs
router.get('/audit-logs', authorizeRoles('admin'), async (req, res) => {
  try {
    const logs = await AuditLog.find().populate('actorId', 'name role').sort({ createdAt: -1 }).limit(50);
    return ok(res, 'Audit logs fetched', logs);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Master Payment Ledger & 2-3 Day Holding Dispatch
router.get('/ledger', authorizeRoles('admin'), async (req, res) => {
  try {
    const [entries, settings] = await Promise.all([
      MasterPaymentLedger.find()
        .populate('userId', 'name phone role')
        .populate('franchiseId', 'garageName franchiseCode bankDetails')
        .sort({ createdAt: -1 }),
      PlatformSettings.findOne({ singletonKey: 'global_config' }),
    ]);

    const nowMs = Date.now();
    const normalized = entries.map((e) => {
      const obj = e.toObject();
      if (obj.settlementStatus === 'holding_window' && obj.eligibleDispatchAt && new Date(obj.eligibleDispatchAt).getTime() <= nowMs) {
        obj.settlementStatus = 'ready_for_dispatch';
      }
      return obj;
    });

    const totalCollectedInFic = normalized.filter((e) => e.direction === 'credit').reduce((s, e) => s + (e.grossAmount || 0), 0);
    const inHoldingWindowAmount = normalized.filter((e) => e.settlementStatus === 'holding_window').reduce((s, e) => s + (e.netAmount || 0), 0);
    const readyForDispatchAmount = normalized.filter((e) => e.settlementStatus === 'ready_for_dispatch').reduce((s, e) => s + (e.netAmount || 0), 0);
    const totalDispatchedAmount = normalized.filter((e) => e.direction === 'debit' && e.settlementStatus === 'dispatched').reduce((s, e) => s + (e.netAmount || 0), 0);
    const totalRoyaltyEarned = normalized.filter((e) => e.direction === 'credit').reduce((s, e) => s + (e.royaltyAmount || 0), 0);
    const ficNetRetained = totalCollectedInFic - totalDispatchedAmount;

    return ok(res, 'Master payment ledger fetched', {
      settlementHoldDays: settings?.settlementHoldDays || 3,
      kpis: {
        totalCollectedInFic,
        inHoldingWindowAmount,
        readyForDispatchAmount,
        totalDispatchedAmount,
        totalRoyaltyEarned,
        ficNetRetained,
      },
      entries: normalized,
    });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/ledger/:id/dispatch', authorizeRoles('admin'), async (req, res) => {
  try {
    const { bankUtr, overrideHold, overrideReason } = req.body;
    const entry = await MasterPaymentLedger.findById(req.params.id);
    if (!entry) return fail(res, 'Ledger entry not found', 404);

    if (entry.eligibleDispatchAt && new Date(entry.eligibleDispatchAt).getTime() > Date.now() && !overrideHold) {
      return fail(res, 'Holding window (2-3 days) has not elapsed yet. Enable Override Hold to dispatch early.', 400);
    }

    const utr = bankUtr || `UTR-${Date.now().toString().slice(-8)}`;
    entry.settlementStatus = 'dispatched';
    entry.dispatchedAt = new Date();
    entry.dispatchedBy = req.user._id;
    entry.gatewayOrBankRef = utr;
    if (overrideReason) entry.notes = `${entry.notes} | Override: ${overrideReason}`;
    await entry.save();

    const count = await MasterPaymentLedger.countDocuments();
    await MasterPaymentLedger.create({
      txnCode: `TXN-2026-${String(count + 1).padStart(4, '0')}`,
      direction: 'debit',
      category: 'franchise_dispatch',
      referenceType: entry.referenceType,
      referenceId: entry.referenceId,
      referenceCode: entry.referenceCode,
      userId: entry.userId,
      userRole: 'franchise_owner',
      franchiseId: entry.franchiseId,
      grossAmount: entry.grossAmount,
      royaltyAmount: entry.royaltyAmount,
      netAmount: entry.netAmount,
      gatewayOrBankRef: utr,
      settlementStatus: 'dispatched',
      deliveredAt: entry.deliveredAt,
      eligibleDispatchAt: entry.eligibleDispatchAt,
      dispatchedAt: new Date(),
      dispatchedBy: req.user._id,
      notes: `Dispatched to franchise (${entry.referenceCode})`,
    });

    if (entry.referenceId) {
      await PaymentAndRoyalty.findOneAndUpdate(
        { bookingId: entry.referenceId },
        { settlementStatus: 'settled', payoutRef: utr, settledAt: new Date() }
      );
    }

    return ok(res, 'Franchise payout dispatched and logged', entry);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/settings/settlement-hold', authorizeRoles('admin'), async (req, res) => {
  try {
    const days = Number(req.body.settlementHoldDays);
    if (![2, 3].includes(days)) return fail(res, 'Hold days must be 2 or 3');
    const settings = await PlatformSettings.findOneAndUpdate(
      { singletonKey: 'global_config' },
      { settlementHoldDays: days },
      { new: true, upsert: true }
    );
    return ok(res, `Settlement holding window set to ${days} days`, { settlementHoldDays: settings.settlementHoldDays });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
