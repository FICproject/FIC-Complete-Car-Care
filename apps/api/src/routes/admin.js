import express from 'express';
import mongoose from 'mongoose';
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
import { sendFranchiseDecisionEmail } from '../utils/emailService.js';
import { notify } from '../services/notificationService.js';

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

// Franchises list & KYC Sanction (exclude heavy kycDocs blobs to avoid Atlas timeouts)
router.get('/franchises', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const franchises = await Franchise.find()
      .select('-kycDocs')
      .populate('ownerId', 'name phone email isActive accountStatus statusReason')
      .sort({ createdAt: -1 })
      .lean();
    return ok(res, 'Franchises fetched', franchises);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Lazy-load KYC documents for a single franchise inspector view
router.get('/franchises/:id/docs', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail(res, 'Invalid franchise ID', 400);
    }
    const franchise = await Franchise.findById(id)
      .select('kycDocs panNumber aadhaarNumber gstin tradeLicenseNo bankDetails')
      .lean();
    if (!franchise) {
      return fail(res, 'Franchise not found', 404);
    }
    return ok(res, 'Franchise documents fetched', franchise);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// POST /api/v1/admin/franchises/:id/request-action — Service Supervisor requests suspend/dismiss with reason
router.post('/franchises/:id/request-action', authorizeRoles('service_sup', 'admin'), async (req, res) => {
  try {
    const action = typeof req.body?.action === 'string' ? req.body.action.trim().toLowerCase() : '';
    const cleanReason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 400) : '';
    if (!['suspend', 'dismiss'].includes(action)) {
      return fail(res, 'action must be suspend or dismiss', 400);
    }
    if (!cleanReason) {
      return fail(res, 'A reason is required to submit this request.', 400);
    }
    const franchise = await Franchise.findById(req.params.id).populate('ownerId', 'name email phone');
    if (!franchise) return fail(res, 'Franchise not found', 404);

    const actionLabel = action === 'suspend' ? 'Suspension' : 'Dismissal / Deletion';
    const reportCode = `ESC-FR-${Math.floor(10000 + Math.random() * 89999)}`;
    const report = await SupervisorReport.create({
      reportCode,
      submittedBy: req.user._id,
      supervisorRole: req.user.role || 'service_sup',
      targetType: 'franchise',
      targetId: franchise._id,
      targetLabel: `${franchise.garageName} (${franchise.franchiseCode || franchise.pincode || ''})`,
      issueCategory: `Franchise ${actionLabel} Request`,
      description: cleanReason,
      status: 'open',
    });

    await notify({
      roles: ['admin'],
      franchiseId: franchise._id,
      title: `URGENT: Franchise ${actionLabel} Request`,
      body: `${req.user.name || 'Service Supervisor'} requested to ${action} ${franchise.garageName}. Reason: ${cleanReason}`,
      category: 'alert',
      subCategory: 'escalation',
      priority: 'urgent',
      isCritical: true,
      eventKey: `franchise.${action}_requested`,
      actionPath: '/admin/onboarding',
      entityType: 'franchise',
      entityId: String(franchise._id),
      sender: { id: req.user._id, name: req.user.name || 'Service Supervisor', role: req.user.role },
      metadata: { reportId: String(report._id), reportCode, requestedAction: action, reason: cleanReason },
    }).catch(() => {});

    return ok(res, `${actionLabel} request sent to Main Admin`, { report }, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// POST /api/v1/admin/franchises/:id/delay-warning — Send delay warning to Franchise Owner
router.post('/franchises/:id/delay-warning', authorizeRoles('service_sup', 'admin'), async (req, res) => {
  try {
    const cleanMsg = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 400) : '';
    if (!cleanMsg) return fail(res, 'Warning message is required.', 400);
    const franchise = await Franchise.findById(req.params.id).populate('ownerId', 'name email phone');
    if (!franchise) return fail(res, 'Franchise not found', 404);

    const reportCode = `DLY-${Math.floor(10000 + Math.random() * 89999)}`;
    const report = await SupervisorReport.create({
      reportCode,
      submittedBy: req.user._id,
      supervisorRole: req.user.role || 'service_sup',
      targetType: 'franchise',
      targetId: franchise._id,
      targetLabel: `${franchise.garageName} (${franchise.franchiseCode || franchise.pincode || ''})`,
      issueCategory: 'Delay Warning',
      description: cleanMsg,
      status: 'open',
    });

    if (franchise.ownerId?._id) {
      await notify({
        userId: franchise.ownerId._id,
        franchiseId: franchise._id,
        title: `Delay Warning — Action Required (${reportCode})`,
        body: `${req.user.name || 'Service Supervisor'}: ${cleanMsg}. Please reply with the reason and expected completion time.`,
        category: 'alert',
        subCategory: 'delay',
        priority: 'urgent',
        isCritical: true,
        eventKey: 'franchise.delay_warning',
        actionPath: '/franchise/bookings',
        entityType: 'franchise',
        entityId: String(franchise._id),
        sender: { id: req.user._id, name: req.user.name || 'Service Supervisor', role: req.user.role },
        metadata: { reportId: String(report._id), reportCode },
      }).catch(() => {});
    }

    return ok(res, 'Delay warning sent to Franchise Owner', { report }, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// POST /api/v1/admin/franchises/:id/delay-reply — Franchise Owner replies with reason & ETA
router.post('/franchises/:id/delay-reply', authorizeRoles('franchise_owner', 'admin'), async (req, res) => {
  try {
    const { reportId } = req.body || {};
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 400) : '';
    const eta = typeof req.body?.eta === 'string' ? req.body.eta.trim().slice(0, 120) : '';
    if (!reason || !eta) return fail(res, 'Both reason and expected completion time (ETA) are required.', 400);

    const franchise = await Franchise.findById(req.params.id);
    if (!franchise) return fail(res, 'Franchise not found', 404);

    if (reportId) {
      await SupervisorReport.findByIdAndUpdate(reportId, {
        adminDirective: `Reason: ${reason} | ETA: ${eta}`,
        status: 'resolved',
        resolvedAt: new Date(),
      });
    }

    await notify({
      roles: ['service_sup', 'admin'],
      franchiseId: franchise._id,
      title: `Delay Reply from ${franchise.garageName}`,
      body: `Reason: ${reason} • Expected completion: ${eta}`,
      category: 'service',
      subCategory: 'delay_reply',
      priority: 'high',
      eventKey: 'franchise.delay_reply',
      actionPath: '/service-sup/franchises',
      entityType: 'franchise',
      entityId: String(franchise._id),
      sender: { id: req.user._id, name: req.user.name || franchise.garageName, role: req.user.role },
      metadata: { reportId: reportId || '', reason, eta },
    }).catch(() => {});

    return ok(res, 'Delay explanation & ETA sent to Supervisor and Admin', { reason, eta });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Franchise Suspend / Reactivate / Dismiss (Main Admin)
router.patch('/franchises/:id/status', authorizeRoles('admin'), async (req, res) => {
  try {
    const action = typeof req.body?.action === 'string' ? req.body.action.trim().toLowerCase() : '';
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 240) : '';
    if (!['suspend', 'reactivate', 'dismiss'].includes(action)) {
      return fail(res, 'Action must be suspend, reactivate, or dismiss', 400);
    }
    if ((action === 'suspend' || action === 'dismiss') && reason.length < 3) {
      return fail(res, 'A brief reason (at least 3 characters) is required for audit compliance', 400);
    }

    const franchise = await Franchise.findById(req.params.id).populate('ownerId', 'name phone email isActive accountStatus');
    if (!franchise) return fail(res, 'Franchise not found', 404);

    const nextFranchiseStatus = action === 'suspend' ? 'suspended' : action === 'dismiss' ? 'dismissed' : 'verified';
    const nextUserStatus = action === 'suspend' ? 'suspended' : action === 'dismiss' ? 'dismissed' : 'active';
    const nextActive = nextUserStatus === 'active';

    franchise.kycStatus = nextFranchiseStatus;
    franchise.rejectionReason = nextActive ? '' : reason;
    franchise.statusUpdatedAt = new Date();
    await franchise.save();

    if (franchise.ownerId?._id) {
      await User.findByIdAndUpdate(franchise.ownerId._id, {
        isActive: nextActive,
        accountStatus: nextUserStatus,
        statusReason: nextActive ? '' : reason,
        statusUpdatedAt: new Date(),
        statusUpdatedBy: req.user._id,
      });

      notify({
        userId: franchise.ownerId._id,
        franchiseId: franchise._id,
        title:
          action === 'suspend'
            ? 'Franchise Access Suspended'
            : action === 'dismiss'
            ? 'Franchise Partnership Dismissed'
            : 'Franchise Access Restored',
        body:
          action === 'reactivate'
            ? `Your franchise hub ${franchise.garageName} has been reactivated by Main Admin.`
            : `Your franchise hub ${franchise.garageName} has been ${nextUserStatus}.${reason ? ` Reason: ${reason}` : ''}`,
        category: 'kyc',
        subCategory: `franchise_${action}`,
        priority: action === 'reactivate' ? 'high' : 'urgent',
        isCritical: action !== 'reactivate',
        eventKey: `franchise.${action}`,
        link: '/franchise-portal',
        mobileScreen: 'Dashboard',
        entityType: 'franchise',
        entityId: franchise._id,
      }).catch(() => {});
    }

    await AuditLog.create({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `FRANCHISE_${action.toUpperCase()}`,
      entityType: 'Franchise',
      entityId: franchise._id.toString(),
      details: `${franchise.garageName} (${franchise.ownerId?.name || 'Owner'}) marked as ${nextFranchiseStatus}${reason ? ` — ${reason}` : ''}`,
    });

    const refreshed = await Franchise.findById(franchise._id).populate(
      'ownerId',
      'name phone email isActive accountStatus statusReason'
    );
    return ok(res, `Franchise ${nextFranchiseStatus} successfully`, refreshed);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/franchises/:id/kyc', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const { kycStatus, rejectionReason, approvedPincodes, authorizedServices, supportedModes, royaltyRule } = req.body;
    const franchise = await Franchise.findById(req.params.id).populate('ownerId', 'name phone email');
    if (!franchise) return fail(res, 'Franchise not found', 404);

    const ALLOWED_KYC = new Set(['pending', 'under_review', 'verified', 'rejected', 'suspended', 'dismissed']);
    if (kycStatus !== undefined && !ALLOWED_KYC.has(kycStatus)) {
      return fail(res, 'Invalid KYC status', 400);
    }
    franchise.kycStatus = kycStatus || franchise.kycStatus;
    if (rejectionReason !== undefined) franchise.rejectionReason = String(rejectionReason || '');
    if (Array.isArray(approvedPincodes)) franchise.approvedPincodes = approvedPincodes;
    if (Array.isArray(authorizedServices)) franchise.authorizedServices = authorizedServices;
    if (Array.isArray(supportedModes)) franchise.supportedModes = supportedModes;
    if (royaltyRule) franchise.royaltyRule = royaltyRule;

    if (kycStatus === 'verified' && !franchise.franchiseCode) {
      const count = await Franchise.countDocuments({ franchiseCode: { $exists: true, $ne: null } });
      franchise.franchiseCode = `FIC-FR-${String(count + 1).padStart(3, '0')}`;
    }

    let emailNotification = null;
    await franchise.save();

    if (['verified', 'rejected'].includes(franchise.kycStatus) && franchise.ownerId?.email) {
      const baseUrl = process.env.APP_BASE_URL || `${req.protocol}://${req.get('host')}`;
      const ownerEmail = franchise.ownerId.email;
      const fid = franchise._id;
      emailNotification = { sent: false, queued: true, to: ownerEmail };
      // Send decision email in background so Approve/Reject responds immediately
      sendFranchiseDecisionEmail({
        to: ownerEmail,
        ownerName: franchise.ownerId.name,
        garageName: franchise.garageName,
        kycStatus: franchise.kycStatus,
        franchiseCode: franchise.franchiseCode,
        approvedPincodes: franchise.approvedPincodes?.length ? franchise.approvedPincodes : [franchise.pincode],
        rejectionReason: franchise.rejectionReason,
        portalUrl: `${baseUrl}/franchise-portal/`,
      })
        .then((result) =>
          Franchise.findByIdAndUpdate(fid, {
            lastEmailNotification: {
              sent: Boolean(result?.sent),
              mode: result?.mode || '',
              to: result?.to || ownerEmail,
              subject: result?.subject || '',
              previewUrl: result?.previewUrl || '',
              preview: result?.preview || '',
              sentAt: new Date(),
            },
          })
        )
        .catch(() => {});
    }

    if (franchise.ownerId?._id && ['verified', 'rejected'].includes(franchise.kycStatus)) {
      notify({
        userId: franchise.ownerId._id,
        franchiseId: franchise._id,
        title: franchise.kycStatus === 'verified' ? 'Franchise Application Approved' : 'Franchise Application Update',
        body:
          franchise.kycStatus === 'verified'
            ? `Your hub ${franchise.garageName} (${franchise.franchiseCode}) is now approved for portal access.`
            : `Your application for ${franchise.garageName} was not approved. ${franchise.rejectionReason || ''}`.trim(),
        category: 'kyc',
        subCategory: `kyc_${franchise.kycStatus}`,
        priority: 'high',
        isCritical: true,
        eventKey: `franchise.kyc_${franchise.kycStatus}`,
        link: '/franchise-portal',
        mobileScreen: 'Dashboard',
        entityType: 'franchise',
        entityId: franchise._id,
      }).catch(() => {});
      notify({
        roles: ['admin', 'service_sup'],
        franchiseId: franchise._id,
        title: franchise.kycStatus === 'verified' ? `Franchise Approved: ${franchise.garageName}` : `Franchise Rejected: ${franchise.garageName}`,
        body: `${franchise.garageName} (${franchise.franchiseCode || franchise.pincode}) was ${franchise.kycStatus === 'verified' ? 'approved and granted portal access' : 'rejected'}.`,
        category: 'approval',
        subCategory: `kyc_${franchise.kycStatus}`,
        priority: 'normal',
        eventKey: `franchise.kyc_${franchise.kycStatus}_ops`,
        link: '/admin/onboarding',
        mobileScreen: 'Franchises',
        entityType: 'franchise',
        entityId: franchise._id,
      }).catch(() => {});
    }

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
      action: `FRANCHISE_KYC_${String(franchise.kycStatus).toUpperCase()}`,
      entityType: 'Franchise',
      entityId: franchise._id.toString(),
      details: `${franchise.garageName} updated to ${franchise.kycStatus}${emailNotification?.to ? ` — email notification dispatched to ${emailNotification.to}` : ''}`,
    });

    return ok(
      res,
      franchise.kycStatus === 'verified'
        ? `Franchise approved and notification email sent to ${franchise.ownerId?.email || 'partner'}`
        : `Franchise KYC updated to ${franchise.kycStatus}`,
      { ...franchise.toObject(), emailNotification }
    );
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

function pickCatalogFields(body = {}) {
  const allowed = ['categoryName', 'serviceName', 'description', 'basePrice', 'doorstepCharge', 'estimatedDurationMins', 'allowedModes', 'imageUrl', 'includedChecks', 'isActive'];
  const out = {};
  for (const key of allowed) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  return out;
}

// Service Catalog CRUD
router.post('/catalog', authorizeRoles('admin'), async (req, res) => {
  try {
    const service = await ServiceCatalog.create(pickCatalogFields(req.body));
    return ok(res, 'Service created', service, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/catalog/:id', authorizeRoles('admin'), async (req, res) => {
  try {
    const updated = await ServiceCatalog.findByIdAndUpdate(req.params.id, pickCatalogFields(req.body), { new: true });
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
      ? (req.user.franchiseId ? { franchiseId: req.user.franchiseId, role: 'technician' } : { _id: null })
      : { role: { $in: ['service_sup', 'insurance_sup', 'technician'] } };
    const staff = await User.find(filter).select('-passwordHash').populate('franchiseId', 'garageName franchiseCode').sort({ createdAt: -1 });
    return ok(res, 'Staff fetched', staff);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/staff', authorizeRoles('admin', 'franchise_owner'), async (req, res) => {
  try {
    const body = req.body || {};
    const allowedRoles = ['service_sup', 'insurance_sup', 'technician'];
    const requestedRole = typeof body.role === 'string' ? body.role.trim() : '';
    const targetRole = req.user.role === 'franchise_owner' ? 'technician' : requestedRole;

    if (!allowedRoles.includes(targetRole)) {
      return fail(res, 'Invalid staff role selected', 400);
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '').slice(-10) : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (name.length < 3 || name.length > 60) {
      return fail(res, 'Full name must be between 3 and 60 characters', 400);
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return fail(res, 'Enter a valid 10-digit Indian mobile number', 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail(res, 'Enter a valid email address', 400);
    }
    if (!password || password.length < 8 || password.length > 32) {
      return fail(res, 'A password of 8 to 32 characters is required', 400);
    }

    const targetFranchiseId =
      req.user.role === 'franchise_owner'
        ? req.user.franchiseId
        : targetRole === 'technician' && typeof body.franchiseId === 'string' && body.franchiseId.trim()
        ? body.franchiseId.trim()
        : null;

    const exists = await User.findOne({ $or: [{ phone }, { email }] });
    if (exists) return fail(res, 'A user with this phone number or email already exists', 409);

    const passwordHash = await bcrypt.hash(password, 10);
    const cleanStr = (v, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
    const skills = Array.isArray(body.skills)
      ? body.skills.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().slice(0, 60))
      : [];
    const assignedPincodes = Array.isArray(body.assignedPincodes)
      ? body.assignedPincodes.filter((p) => typeof p === 'string' && /^\d{6}$/.test(p.trim())).map((p) => p.trim())
      : typeof body.assignedPincodes === 'string'
      ? body.assignedPincodes
          .split(',')
          .map((p) => p.trim())
          .filter((p) => /^\d{6}$/.test(p))
      : [];
    const expNum = Number(body.experienceYears);
    const experienceYears = Number.isFinite(expNum) && expNum >= 0 && expNum <= 50 ? expNum : 0;

    const rolePrefix = targetRole === 'technician' ? 'TECH' : targetRole === 'insurance_sup' ? 'INS' : 'SUP';
    const employeeCode = cleanStr(body.employeeCode, 30) || `FIC-${rolePrefix}-${Math.floor(100 + Math.random() * 900)}`;

    const emergencyObj = body.emergencyContact && typeof body.emergencyContact === 'object' ? body.emergencyContact : {};

    const created = await User.create({
      name,
      phone,
      email,
      passwordHash,
      role: targetRole,
      franchiseId: targetFranchiseId,
      recruitedBy: req.user.role === 'franchise_owner' ? 'franchise_owner' : 'admin',
      employeeCode,
      designation: cleanStr(body.designation, 60),
      dob: cleanStr(body.dob, 20),
      gender: cleanStr(body.gender, 20),
      address: cleanStr(body.address, 200),
      city: cleanStr(body.city, 60),
      state: cleanStr(body.state, 60),
      pincode: cleanStr(body.pincode, 10),
      employmentType: cleanStr(body.employmentType, 30) || 'Full-Time',
      workShift: cleanStr(body.workShift, 40) || 'General (9 AM - 6 PM)',
      joiningDate: cleanStr(body.joiningDate, 20) || new Date().toISOString().split('T')[0],
      experienceYears,
      idProofType: cleanStr(body.idProofType, 30),
      idProofNumber: cleanStr(body.idProofNumber, 40).toUpperCase(),
      drivingLicenseNo: cleanStr(body.drivingLicenseNo, 40).toUpperCase(),
      irdaiLicenseNo: cleanStr(body.irdaiLicenseNo, 40).toUpperCase(),
      reportingManager: cleanStr(body.reportingManager, 60),
      skills,
      payoutUpiId: cleanStr(body.payoutUpiId, 60),
      assignedZone: cleanStr(body.assignedZone, 60),
      assignedPincodes,
      emergencyContact: {
        name: cleanStr(emergencyObj.name || body.emergencyContactName, 60),
        relation: cleanStr(emergencyObj.relation || body.emergencyContactRelation, 40),
        phone: cleanStr(emergencyObj.phone || body.emergencyContactPhone, 15).replace(/\D/g, '').slice(-10),
      },
      isActive: body.isActive !== false,
      referralCode: `FIC-${targetRole.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
    });

    const populated = await User.findById(created._id).select('-passwordHash').populate('franchiseId', 'garageName franchiseCode');
    notify({
      userId: created._id,
      franchiseId: targetFranchiseId || null,
      title: 'Welcome to FIC CCCP',
      body: `Your ${targetRole.replace(/_/g, ' ')} account (${employeeCode || email}) is ready. Sign in to view your workspace.`,
      category: 'security',
      subCategory: 'staff_onboarded',
      priority: 'high',
      eventKey: 'staff.created',
      link: targetRole === 'technician' ? '/technician-portal' : '/admin-portal',
      mobileScreen: 'Dashboard',
      entityType: 'user',
      entityId: created._id,
    }).catch(() => {});
    return ok(res, 'Staff/Technician created', populated, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Edit staff/technician details or availability
router.patch('/staff/:id', authorizeRoles('admin', 'franchise_owner'), async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) return fail(res, 'Staff member not found', 404);
    if (req.user.role === 'franchise_owner') {
      if (target.role !== 'technician') {
        return fail(res, 'Forbidden: Franchise owners can only edit technician accounts', 403);
      }
      if (!req.user.franchiseId || String(target.franchiseId) !== String(req.user.franchiseId)) {
        return fail(res, 'Forbidden: This technician belongs to another franchise', 403);
      }
    }
    const body = req.body || {};
    if (typeof body.name === 'string' && body.name.trim().length >= 2) target.name = body.name.trim().slice(0, 80);
    if (typeof body.phone === 'string' && /^[6-9]\d{9}$/.test(body.phone.replace(/\D/g, '').slice(-10))) {
      target.phone = body.phone.replace(/\D/g, '').slice(-10);
    }
    if (typeof body.designation === 'string') target.designation = body.designation.trim().slice(0, 80);
    if (typeof body.workShift === 'string') target.workShift = body.workShift.trim().slice(0, 60);
    if (typeof body.payoutUpiId === 'string') target.payoutUpiId = body.payoutUpiId.trim().slice(0, 80);
    if (Array.isArray(body.skills)) target.skills = body.skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 20);
    if (body.experienceYears !== undefined && Number.isFinite(Number(body.experienceYears))) {
      target.experienceYears = Math.max(0, Math.min(50, Number(body.experienceYears)));
    }
    if (typeof body.isOnDuty === 'boolean') target.isOnDuty = body.isOnDuty;
    if (typeof body.availability === 'string') {
      target.isOnDuty = body.availability.toLowerCase() !== 'off duty' && body.availability.toLowerCase() !== 'offline';
    }
    await target.save();
    const safe = target.toObject();
    delete safe.passwordHash;
    emitRealtimeEvent({
      event: 'technician:updated',
      data: safe,
      userIds: [target._id],
      franchiseIds: target.franchiseId ? [target.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    return ok(res, 'Staff profile updated', safe);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// User Governance: Suspend / Reactivate / Dismiss
// Admin: supervisors, franchise owners, customers, technicians
// Franchise Owner: strictly technicians assigned to their own franchiseId
router.patch('/users/:id/status', authorizeRoles('admin', 'franchise_owner'), async (req, res) => {
  try {
    const action = typeof req.body?.action === 'string' ? req.body.action.trim().toLowerCase() : '';
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 240) : '';
    if (!['suspend', 'reactivate', 'dismiss'].includes(action)) {
      return fail(res, 'Action must be suspend, reactivate, or dismiss', 400);
    }
    if ((action === 'suspend' || action === 'dismiss') && reason.length < 3) {
      return fail(res, 'A brief reason (at least 3 characters) is required for audit compliance', 400);
    }

    const target = await User.findById(req.params.id);
    if (!target) return fail(res, 'User not found', 404);
    if (target.accountStatus === 'dismissed' && action === 'reactivate') {
      return fail(res, 'Permanently dismissed accounts cannot be reactivated', 400);
    }

    if (String(target._id) === String(req.user._id)) {
      return fail(res, 'You cannot suspend or dismiss your own account', 400);
    }
    if (target.role === 'admin') {
      return fail(res, 'Admin accounts cannot be suspended or dismissed via this action', 403);
    }

    if (req.user.role === 'franchise_owner') {
      if (target.role !== 'technician') {
        return fail(res, 'Forbidden: Franchise owners can only manage technician accounts', 403);
      }
      if (!req.user.franchiseId || String(target.franchiseId) !== String(req.user.franchiseId)) {
        return fail(res, 'Forbidden: This technician does not belong to your franchise', 403);
      }
    }

    const nextStatus = action === 'suspend' ? 'suspended' : action === 'dismiss' ? 'dismissed' : 'active';
    const nextActive = nextStatus === 'active';

    target.accountStatus = nextStatus;
    target.isActive = nextActive;
    target.statusReason = nextActive ? '' : reason;
    target.statusUpdatedAt = new Date();
    target.statusUpdatedBy = req.user._id;
    if (!nextActive) target.isOnDuty = false;
    await target.save();

    // If an admin updates a franchise_owner user directly, keep the linked Franchise record in sync
    if (target.role === 'franchise_owner' && target.franchiseId) {
      await Franchise.findByIdAndUpdate(target.franchiseId, {
        kycStatus: nextStatus === 'active' ? 'verified' : nextStatus,
        rejectionReason: nextActive ? '' : reason,
        statusUpdatedAt: new Date(),
      }).catch(() => {});
    }

    notify({
      userId: target._id,
      franchiseId: target.franchiseId || null,
      title:
        action === 'suspend'
          ? 'Account Suspended'
          : action === 'dismiss'
          ? 'Account Dismissed'
          : 'Account Reactivated',
      body:
        action === 'reactivate'
          ? 'Your portal account access has been restored.'
          : `Your account has been ${nextStatus} by ${req.user.role === 'franchise_owner' ? 'your Franchise Owner' : 'Main Admin'}.${reason ? ` Reason: ${reason}` : ''}`,
      category: 'security',
      subCategory: `account_${action}`,
      priority: action === 'reactivate' ? 'high' : 'urgent',
      isCritical: true,
      eventKey: `account.${action}`,
      link: target.role === 'technician' ? '/technician-portal' : target.role === 'franchise_owner' ? '/franchise-portal' : '/account',
      mobileScreen: 'Profile',
      entityType: 'user',
      entityId: target._id,
    }).catch(() => {});

    await AuditLog.create({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `USER_${action.toUpperCase()}`,
      entityType: 'User',
      entityId: target._id.toString(),
      details: `${target.name} (${target.role}) marked as ${nextStatus}${reason ? ` — ${reason}` : ''}`,
    }).catch(() => {});

    const safe = await User.findById(target._id)
      .select('-passwordHash')
      .populate('franchiseId', 'garageName franchiseCode');
    return ok(res, `${target.name} has been ${nextStatus}`, safe);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.delete('/technicians/:id', authorizeRoles('admin', 'franchise_owner'), async (req, res) => {
  try {
    const filter = { _id: req.params.id, role: 'technician' };
    if (req.user.role === 'franchise_owner') {
      filter.franchiseId = req.user.franchiseId;
    }
    const deleted = await User.findOneAndDelete(filter);
    if (!deleted) return fail(res, 'Technician not found', 404);
    return ok(res, `${deleted.name} removed`, { id: deleted._id });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/check-user-availability', authorizeRoles('admin', 'franchise_owner'), async (req, res) => {
  try {
    const mobile = String(req.query.mobile || '').replace(/\D/g, '').slice(-10);
    const email = String(req.query.email || '').trim().toLowerCase();
    const [mobileUser, emailUser] = await Promise.all([
      mobile.length === 10 ? User.findOne({ phone: mobile }).select('_id').lean() : null,
      email ? User.findOne({ email }).select('_id').lean() : null,
    ]);
    return ok(res, 'Availability checked', {
      mobileExists: Boolean(mobileUser),
      emailExists: Boolean(emailUser),
    });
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
    if (updated?.franchiseId) {
      const fr = await Franchise.findById(updated.franchiseId).select('ownerId garageName').lean().catch(() => null);
      if (fr?.ownerId) {
        notify({
          userId: fr.ownerId,
          franchiseId: fr._id,
          title: `Settlement ${String(settlementStatus || 'updated').replace(/_/g, ' ')}`,
          body: `Your payout settlement${updated.payoutRef ? ` (Ref: ${updated.payoutRef})` : ''} has been marked ${String(settlementStatus || 'updated').replace(/_/g, ' ')}.`,
          category: 'payment',
          subCategory: 'settlement_updated',
          priority: 'high',
          eventKey: 'settlement.updated',
          link: '/franchise-portal/billing',
          mobileScreen: 'Earnings',
          entityType: 'settlement',
          entityId: updated._id,
        }).catch(() => {});
      }
    }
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
    notify({
      targetRole: 'insurance_sup',
      title: 'Referral Reward Config Updated',
      body: `Technician referral mode is now ${settings.techReferralConfig.rewardMode} (${settings.techReferralConfig.isEnabled ? 'enabled' : 'paused'}).`,
      category: 'system',
      subCategory: 'referral_config_updated',
      priority: 'normal',
      eventKey: 'settings.referral_config_updated',
      link: '/admin-portal/insurance',
      mobileScreen: 'Settings',
      entityType: 'settings',
      entityId: settings._id,
    }).catch(() => {});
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
    if (updated?.technicianId) {
      notify({
        userId: updated.technicianId,
        franchiseId: updated.franchiseId || null,
        title: 'Referral Reward Paid',
        body: `Your referral reward of ₹${Number(updated.rewardAmount || 0).toLocaleString('en-IN')} has been paid (Ref: ${updated.payoutRef}).`,
        category: 'referral',
        subCategory: 'reward_paid',
        priority: 'high',
        eventKey: 'referral.paid',
        link: '/technician-portal/referrals',
        mobileScreen: 'Referrals',
        entityType: 'referral',
        entityId: updated._id,
      }).catch(() => {});
    }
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
    if (entry.franchiseId) {
      const fr = await Franchise.findById(entry.franchiseId).select('ownerId').lean().catch(() => null);
      if (fr?.ownerId) {
        notify({
          userId: fr.ownerId,
          franchiseId: fr._id,
          title: `Payout Dispatched (${entry.referenceCode || 'Ledger'})`,
          body: `₹${Number(entry.netAmount || 0).toLocaleString('en-IN')} has been dispatched to your bank account (UTR: ${utr}).`,
          category: 'payment',
          subCategory: 'payout_dispatched',
          priority: 'high',
          eventKey: 'ledger.dispatched',
          link: '/franchise-portal/billing',
          mobileScreen: 'Earnings',
          entityType: 'ledger',
          entityId: entry._id,
        }).catch(() => {});
      }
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
