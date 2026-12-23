import express from 'express';
import crypto from 'crypto';
import { InsuranceLead } from '../models/InsuranceLead.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { ReferralRewardLedger } from '../models/ReferralRewardLedger.js';
import { CarModelInsurancePolicy } from '../models/CarModelInsurancePolicy.js';
import { InsuranceSupervisorReport } from '../models/InsuranceSupervisorReport.js';
import { VehicleMasterCatalog } from '../models/VehicleMasterCatalog.js';
import { InsurancePolicyApplication } from '../models/InsurancePolicyApplication.js';
import { InsuranceCatalogPlan } from '../models/InsuranceCatalogPlan.js';
import { ok, fail, verifyJWT, authorizeRoles } from '../middleware/auth.js';
import {
  buildFallbackPolicyPdfBuffer,
  sanitizePolicyFilename,
  serializeLeadForClient,
  validateUploadedPolicyDoc,
} from '../utils/policyPdf.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import { notify } from '../services/notificationService.js';

const router = express.Router();

// Public quick quote lead capture
router.post('/public/insurance-quote', async (req, res) => {
  try {
    const { customerName, customerPhone, vehicleRegNo, inquiryType } = req.body;
    if (!customerPhone || !vehicleRegNo) return fail(res, 'Mobile and Vehicle Reg No. are required');
    const count = await InsuranceLead.countDocuments();
    const lead = await InsuranceLead.create({
      leadCode: `INS-${515 + count}`,
      customerName: customerName || 'Website Visitor',
      customerPhone,
      vehicleRegNo,
      inquiryType: inquiryType || 'Renewal',
      status: 'new',
    });
    emitRealtimeEvent({
      event: 'insurance:updated',
      data: { action: 'created', lead },
      roles: ['admin', 'insurance_sup'],
    });
    return ok(res, 'Insurance quote request received', lead, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Cascading Vehicle Master Options (Brands -> CarTypes -> Models -> FuelTypes)
router.get('/vehicles/master-options', async (req, res) => {
  try {
    const { brand, carType } = req.query;
    const all = await VehicleMasterCatalog.find({ isActive: true });
    const brands = [...new Set(all.map((v) => v.brand))].sort();

    const byBrand = brand ? all.filter((v) => v.brand === brand) : all;
    const carTypes = [...new Set(byBrand.map((v) => v.carType))].sort();

    const byType = carType ? byBrand.filter((v) => v.carType === carType) : byBrand;
    const models = [...new Set(byType.map((v) => v.model))].sort();
    const fuelTypes = [...new Set(byType.flatMap((v) => v.fuelTypes || []))];

    return ok(res, 'Vehicle master options fetched', { brands, carTypes, models, fuelTypes });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Public Multi-Insurer Plans for Landing Page
router.get('/public/insurance-plans', async (req, res) => {
  try {
    const { insurerName, brand, carType, model, fuelType, planCategory } = req.query;
    const filter = { isActive: true, showOnLanding: true };
    if (insurerName) filter.insurerName = insurerName;
    if (brand) filter.brand = brand;
    if (carType) filter.carType = carType;
    if (model) filter.model = model;
    if (fuelType) filter.fuelType = fuelType;
    if (planCategory) filter.planCategory = planCategory;

    const plans = await InsuranceCatalogPlan.find(filter).sort({ updatedAt: -1 });
    return ok(res, 'Published multi-insurer plans fetched', plans);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Public Customer Application from Multi-Insurer Plan Card (creates InsuranceLead)
router.post('/public/insurance-apply', async (req, res) => {
  try {
    const { selectedCatalogPlanId, customerName, customerPhone, vehicleRegNo, inquiryType, referralCode, notes } = req.body;
    if (!customerName || !customerPhone || !vehicleRegNo) {
      return fail(res, 'Name, 10-digit Mobile, and Car Reg No. are required');
    }

    let selectedPlanSnapshot = null;
    if (selectedCatalogPlanId) {
      const plan = await InsuranceCatalogPlan.findById(selectedCatalogPlanId);
      if (plan) {
        selectedPlanSnapshot = {
          insurerName: plan.insurerName,
          planTitle: plan.planTitle,
          planCategory: plan.planCategory,
          brand: plan.brand,
          carType: plan.carType,
          model: plan.model,
          fuelType: plan.fuelType,
          indicativeAmount: plan.indicativeAmount,
        };
      }
    }

    const count = await InsuranceLead.countDocuments();
    const lead = await InsuranceLead.create({
      leadCode: `INS-${530 + count}`,
      recordCategory: 'policy_enquiry',
      customerName,
      customerPhone,
      vehicleRegNo,
      inquiryType: inquiryType || 'Renewal',
      selectedCatalogPlanId: selectedCatalogPlanId || null,
      selectedPlanSnapshot,
      notes: notes || (referralCode ? `Referral Code: ${referralCode}` : ''),
      status: 'new',
    });

    notify({
      targetRole: 'insurance_sup',
      title: `New Insurance Request (${lead.leadCode})`,
      body: `${lead.customerName || 'Customer'} applied for insurance (${lead.vehicleRegNo || 'vehicle'}).`,
      category: 'insurance',
      subCategory: 'lead_created',
      priority: 'high',
      eventKey: 'insurance.public_applied',
      link: '/admin-portal/insurance',
      mobileScreen: 'Leads',
      entityType: 'insurance',
      entityId: lead._id,
    }).catch(() => {});

    return ok(res, 'Insurance application submitted', lead, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Public Published Insurance Policies for Landing Page
router.get('/public/insurance-policies', async (req, res) => {
  try {
    const policies = await CarModelInsurancePolicy.find({ isActive: true, isPublished: true }).sort({ updatedAt: -1 });
    return ok(res, 'Published insurance policies fetched', policies);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Public Customer Policy Application Submission
router.post('/public/insurance-applications', async (req, res) => {
  try {
    const { policyId, customerName, customerPhone, customerEmail, vehicleRegNo, manufacturingYear, rtoCity, policyStatus, claimMade, referralCode } = req.body;
    if (!policyId || !customerName || !customerPhone || !vehicleRegNo) {
      return fail(res, 'Policy, Name, Mobile, and Car Reg No. are required');
    }
    const policy = await CarModelInsurancePolicy.findById(policyId);
    if (!policy) return fail(res, 'Selected policy not found', 404);

    const count = await InsurancePolicyApplication.countDocuments();
    const application = await InsurancePolicyApplication.create({
      applicationCode: `APP-${1001 + count}`,
      policyId: policy._id,
      policySnapshot: {
        brand: policy.brand || policy.make,
        carType: policy.carType || policy.vehicleClass,
        model: policy.model,
        fuelType: policy.fuelType,
        coverageType: policy.coverageType,
        planName: policy.planName,
        quotedAmount: policy.quotedAmount || policy.indicativePremiumMin,
      },
      customerName,
      customerPhone,
      customerEmail: customerEmail || '',
      vehicleRegNo,
      manufacturingYear: manufacturingYear || '',
      rtoCity: rtoCity || '',
      policyStatus: policyStatus || 'Renewal Due',
      claimMade: Boolean(claimMade),
      referralCode: referralCode || '',
      status: 'new',
    });

    notify({
      targetRole: 'insurance_sup',
      title: `New Policy Application (${application.applicationCode})`,
      body: `${customerName} applied for ${policy.planName || policy.model || 'insurance'} (${vehicleRegNo}).`,
      category: 'insurance',
      subCategory: 'application_created',
      priority: 'high',
      eventKey: 'insurance.application_created',
      link: '/admin-portal/insurance',
      mobileScreen: 'Leads',
      entityType: 'insurance_application',
      entityId: application._id,
    }).catch(() => {});

    return ok(res, 'Insurance application submitted successfully', application, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.use(verifyJWT);

const ALLOWED_FUEL_TYPES = new Set(['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid']);
const ALLOWED_POLICY_TYPES = new Set(['New Car', 'Renewal', 'Expired']);
const ALLOWED_PLAN_TYPES = new Set(['Zero-Dep', 'Comprehensive', 'Standalone OD', 'Third-Party']);
const ALLOWED_NCB_SLABS = new Set([0, 20, 25, 35, 45, 50]);
const ALLOWED_LEAD_STATUSES = new Set([
  'new',
  'contacted',
  'filling_in_app',
  'details_collected',
  'otp_pending',
  'call_for_otp',
  'quoted',
  'quote_sent',
  'payment_completed',
  'policy_issued',
  'rejected',
]);

const ALLOWED_PAYMENT_METHODS = new Set(['UPI', 'Credit / Debit Card', 'Net Banking']);

function customerOwnsLead(user, lead) {
  if (!user || !lead) return false;
  const userId = String(user._id || '');
  const leadCustId = String(lead.customerId?._id || lead.customerId || '');
  const leadRefId = String(lead.referredBy?._id || lead.referredBy || '');
  if (userId && (leadCustId === userId || leadRefId === userId)) return true;
  const userPhone = sanitizePhoneDigits(user.phone);
  const leadPhone = sanitizePhoneDigits(lead.customerPhone);
  return userPhone.length === 10 && leadPhone === userPhone;
}

function normalizePolicyTypeValue(val) {
  const s = String(val || '').trim().toLowerCase();
  if (s === 'new car' || s === 'new_car' || s === 'new') return 'New Car';
  if (s === 'expired') return 'Expired';
  return 'Renewal';
}

function normalizePlanTypeValue(val) {
  const s = String(val || '').trim().toLowerCase();
  if (s === 'zero-dep' || s === 'zero_dep' || s === 'zero dep') return 'Zero-Dep';
  if (s === 'standalone od' || s === 'standalone_od') return 'Standalone OD';
  if (s === 'third-party' || s === 'third_party' || s === 'third party') return 'Third-Party';
  return 'Comprehensive';
}

function mapPlanToLegacyPolicyType(planType) {
  if (planType === 'Standalone OD') return 'standalone_od';
  if (planType === 'Third-Party') return 'third_party';
  return 'comprehensive';
}

function sanitizePhoneDigits(raw) {
  return String(raw || '').replace(/\D/g, '').slice(-10);
}

router.get('/insurance/leads', async (req, res) => {
  try {
    if (req.user.role === 'service_sup') {
      return fail(res, 'Forbidden: insufficient role permissions', 403);
    }
    let filter = {};
    if (req.user.role === 'technician' || req.user.role === 'franchise_owner') {
      filter = { $or: [{ referredBy: req.user._id }, { customerId: req.user._id }] };
    } else if (req.user.role === 'customer') {
      const orClauses = [{ referredBy: req.user._id }, { customerId: req.user._id }];
      const userPhone = sanitizePhoneDigits(req.user.phone);
      if (userPhone.length === 10) {
        orClauses.push({ customerPhone: userPhone });
      }
      filter = { $or: orClauses };
    }
    const leads = await InsuranceLead.find(filter)
      .populate('referredBy', 'name role phone')
      .sort({ updatedAt: -1, createdAt: -1 });
    return ok(res, 'Insurance leads fetched', leads.map(serializeLeadForClient));
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/insurance/leads', async (req, res) => {
  try {
    const body = req.body || {};
    const customerName = String(body.customerName || '').trim().slice(0, 100);
    const customerPhone = sanitizePhoneDigits(body.customerPhone);
    const vehicleRegNo = String(body.vehicleRegNo || body.vehicleReg || body.regNumber || '')
      .trim()
      .toUpperCase()
      .slice(0, 24);
    if (customerName.length < 2 || customerPhone.length < 10 || vehicleRegNo.length < 3) {
      return fail(res, 'Customer name, 10-digit mobile number, and registration number are required');
    }

    const carMake = String(body.carMake || '').trim().slice(0, 60);
    const carModel = String(body.carModel || '').trim().slice(0, 60);
    const carVariant = String(body.carVariant || '').trim().slice(0, 60);
    const fuelType = ALLOWED_FUEL_TYPES.has(String(body.fuelType || '')) ? String(body.fuelType) : 'Petrol';
    const rawYear = Number(body.regYear);
    const regYear = Number.isFinite(rawYear) && rawYear >= 1995 && rawYear <= 2030 ? Math.round(rawYear) : new Date().getFullYear();
    const rtoCode = String(body.rtoCode || vehicleRegNo.slice(0, 5) || '').trim().toUpperCase().slice(0, 16);
    const policyType = ALLOWED_POLICY_TYPES.has(String(body.policyType || ''))
      ? String(body.policyType)
      : normalizePolicyTypeValue(body.policyType || body.inquiryType);
    const planType = ALLOWED_PLAN_TYPES.has(String(body.planType || ''))
      ? String(body.planType)
      : normalizePlanTypeValue(body.planType || body.policyType);
    const previousExpiryDate = String(body.previousExpiryDate || '').trim().slice(0, 20);
    const claimMadeLastYear = Boolean(body.claimMadeLastYear);
    const rawNcb = Number(body.ncbPercent);
    const ncbPercent = claimMadeLastYear ? 0 : ALLOWED_NCB_SLABS.has(rawNcb) ? rawNcb : 25;
    const notes = String(body.notes || '').trim().slice(0, 1000);
    const recordCategory = body.recordCategory === 'claim_assistance' ? 'claim_assistance' : 'policy_enquiry';
    const legacyPolicyType = mapPlanToLegacyPolicyType(planType);

    let lockedRewardAmount = 0;
    if (req.user.role === 'technician') {
      const settings = await PlatformSettings.findOne({ singletonKey: 'global_config' });
      const cfg = settings?.techReferralConfig;
      if (cfg?.isEnabled !== false) {
        if (cfg?.rewardMode === 'tiered_by_policy') {
          const pType = legacyPolicyType || 'comprehensive';
          lockedRewardAmount = pType === 'third_party' ? (cfg.tieredAmounts?.thirdParty || 150) : pType === 'standalone_od' ? (cfg.tieredAmounts?.standaloneOd || 250) : (cfg.tieredAmounts?.comprehensive || 400);
        } else {
          lockedRewardAmount = cfg?.fixedAmount || 300;
        }
      }
    }

    const makeModelVariant =
      [carMake, carModel, carVariant].filter(Boolean).join(' ').trim() ||
      String(body.vehicleMakeModel || body.vehicleModel || '').trim().slice(0, 140);

    const count = await InsuranceLead.countDocuments();
    const lead = await InsuranceLead.create({
      leadCode: `INS-${520 + count}-${String(Date.now()).slice(-3)}`,
      recordCategory,
      referredBy: req.user._id,
      referrerRole: req.user.role,
      lockedRewardAmount,
      customerId: req.user.role === 'customer' ? req.user._id : null,
      source:
        req.user.role === 'technician'
          ? 'Technician Referral'
          : req.user.role === 'customer'
          ? 'Website Quote Form'
          : String(body.source || 'Website Quote Form').trim().slice(0, 60),
      customerName,
      customerPhone,
      vehicleRegNo,
      carMake,
      carModel,
      carVariant,
      fuelType,
      regYear,
      rtoCode,
      policyType,
      previousExpiryDate,
      planType,
      claimMadeLastYear,
      ncbPercent,
      inquiryType: policyType,
      vehicleDetails: {
        makeModelVariant,
        regYear: String(regYear),
        rto: rtoCode,
      },
      policyDetails: {
        policyType: legacyPolicyType,
        prevExpiryDate: previousExpiryDate,
        claimMade: claimMadeLastYear,
        ncbPercent,
      },
      claimDetails: body.claimDetails && typeof body.claimDetails === 'object' ? {
        claimType: ['Cashless', 'Reimbursement'].includes(body.claimDetails.claimType) ? body.claimDetails.claimType : '',
        incidentDate: String(body.claimDetails.incidentDate || '').slice(0, 20),
        description: String(body.claimDetails.description || '').slice(0, 500),
      } : {},
      inspectionStatus: policyType === 'Expired' ? 'Photos Requested' : 'Not Required',
      notes,
      status: 'new',
    });

    const serialized = serializeLeadForClient(lead);
    emitRealtimeEvent({
      event: 'insurance:updated',
      data: { action: 'created', lead: serialized },
      userIds: [lead.customerId, lead.referredBy].filter(Boolean),
      roles: ['admin', 'insurance_sup'],
    });
    if (lead.customerId) {
      notify({
        userId: lead.customerId,
        title: `Insurance Request Submitted (${lead.leadCode})`,
        body: `Your insurance request for ${lead.vehicleRegNo || 'your vehicle'} is assigned to our Insurance Desk.`,
        category: 'insurance',
        subCategory: 'lead_submitted',
        priority: 'normal',
        eventKey: 'insurance.lead_created_customer',
        link: '/account/insurance',
        mobileScreen: 'Insurance',
        entityType: 'insurance',
        entityId: lead._id,
      }).catch(() => {});
    }
    notify({
      targetRole: 'insurance_sup',
      title: `New Insurance Lead (${lead.leadCode})`,
      body: `${lead.customerName || 'Customer'} · ${lead.vehicleRegNo || ''} (${lead.policyType || 'Inquiry'}).`,
      category: 'insurance',
      subCategory: 'lead_created',
      priority: 'high',
      eventKey: 'insurance.lead_created',
      link: '/admin-portal/insurance',
      mobileScreen: 'Leads',
      entityType: 'insurance',
      entityId: lead._id,
    }).catch(() => {});
    if (lead.referredBy && lead.referrerRole === 'technician') {
      notify({
        userId: lead.referredBy,
        title: `Referral Logged (${lead.leadCode})`,
        body: `Your insurance referral for ${lead.vehicleRegNo || 'a vehicle'} is locked at ₹${lockedRewardAmount || 0} upon policy issuance.`,
        category: 'referral',
        subCategory: 'referral_created',
        priority: 'normal',
        eventKey: 'referral.lead_created',
        link: '/technician-portal/referrals',
        mobileScreen: 'Referrals',
        entityType: 'insurance',
        entityId: lead._id,
      }).catch(() => {});
    }
    return ok(
      res,
      req.user.role === 'technician'
        ? `Insurance referral logged (Locked reward: ₹${lockedRewardAmount})`
        : 'Insurance request submitted to Insurance Supervisor',
      serialized,
      201
    );
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/insurance/leads/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const lead = await InsuranceLead.findById(req.params.id).populate('referredBy', 'role franchiseId');
    if (!lead) return fail(res, 'Lead not found', 404);

    const prevStatus = lead.status;
    const body = req.body || {};

    if (body.status !== undefined) {
      const nextStatus = String(body.status).trim();
      if (!ALLOWED_LEAD_STATUSES.has(nextStatus)) {
        return fail(res, 'Invalid insurance lead status');
      }
      lead.status = nextStatus;
    }
    if (body.insurerName !== undefined) {
      lead.insurerName = String(body.insurerName).trim().slice(0, 80);
      lead.policyDetails.insurerPartner = lead.insurerName;
      if (lead.insurerName) lead.policyDetails.partnerSource = lead.insurerName;
    }
    if (body.idvAmount !== undefined && Number.isFinite(Number(body.idvAmount))) {
      lead.idvAmount = Math.max(0, Math.round(Number(body.idvAmount)));
    }
    if (body.quotedPremium !== undefined && Number.isFinite(Number(body.quotedPremium))) {
      lead.quotedPremium = Math.max(0, Math.round(Number(body.quotedPremium)));
      lead.policyDetails.quotedPremium = lead.quotedPremium;
    }
    if (body.ficEarnings !== undefined && Number.isFinite(Number(body.ficEarnings))) {
      lead.ficEarnings = Math.max(0, Math.round(Number(body.ficEarnings)));
      lead.policyDetails.ficEarningsAmount = lead.ficEarnings;
    }
    if (body.policyNumber !== undefined) {
      lead.policyNumber = String(body.policyNumber).trim().slice(0, 80);
      lead.policyDetails.policyNumber = lead.policyNumber;
    }
    if (body.nextExpiryDate !== undefined) {
      lead.nextExpiryDate = String(body.nextExpiryDate).trim().slice(0, 20);
    }
    if (body.planType !== undefined && ALLOWED_PLAN_TYPES.has(String(body.planType))) {
      lead.planType = String(body.planType);
      lead.policyDetails.policyType = mapPlanToLegacyPolicyType(lead.planType);
    }
    if (Array.isArray(body.addons)) {
      lead.addons = body.addons.slice(0, 12).map((a) => String(a).trim().slice(0, 60)).filter(Boolean);
      lead.policyDetails.addOns = lead.addons;
    }
    if (body.lastOtpNote !== undefined) {
      lead.lastOtpNote = String(body.lastOtpNote).trim().slice(0, 400);
      lead.otpCallCount = Math.min(100, Number(lead.otpCallCount || 0) + 1);
    }
    if (body.inspectionStatus !== undefined) {
      lead.inspectionStatus = String(body.inspectionStatus).trim().slice(0, 80);
    }
    if (body.notes !== undefined) {
      lead.notes = String(body.notes).trim().slice(0, 1000);
    }
    if (body.policyDetails && typeof body.policyDetails === 'object') {
      const pd = body.policyDetails;
      if (pd.insurerPartner !== undefined) {
        lead.insurerName = String(pd.insurerPartner).trim().slice(0, 80);
        lead.policyDetails.insurerPartner = lead.insurerName;
      }
      if (pd.quotedPremium !== undefined && Number.isFinite(Number(pd.quotedPremium))) {
        lead.quotedPremium = Math.max(0, Math.round(Number(pd.quotedPremium)));
        lead.policyDetails.quotedPremium = lead.quotedPremium;
      }
      if (pd.policyNumber !== undefined) {
        lead.policyNumber = String(pd.policyNumber).trim().slice(0, 80);
        lead.policyDetails.policyNumber = lead.policyNumber;
      }
    }

    if (body.policyDocument && typeof body.policyDocument === 'object') {
      const checked = validateUploadedPolicyDoc(body.policyDocument);
      if (!checked.valid) {
        return fail(res, checked.message, 400);
      }
      lead.docs = lead.docs || {};
      lead.docs.issuedPolicyFileName = checked.fileName;
      lead.docs.issuedPolicyMimeType = checked.mimeType;
      lead.docs.issuedPolicyData = checked.base64Data;
      lead.docs.issuedPolicyUploadedAt = new Date();
      lead.docs.issuedPolicyPdfUrl = `/api/v1/insurance/leads/${lead._id}/document`;
    }

    lead.assignedSupId = req.user._id;
    if (lead.status === 'policy_issued' && !lead.policyDetails?.issuedAt) {
      lead.policyDetails.issuedAt = new Date();
    }
    await lead.save();

    // Auto-credit Technician ReferralRewardLedger when transitioning to policy_issued
    if (prevStatus !== 'policy_issued' && lead.status === 'policy_issued' && lead.referrerRole === 'technician' && lead.referredBy) {
      const exists = await ReferralRewardLedger.findOne({ leadId: lead._id });
      if (!exists && lead.lockedRewardAmount > 0) {
        const count = await ReferralRewardLedger.countDocuments();
        await ReferralRewardLedger.create({
          rewardCode: `REW-2026-${String(count + 1).padStart(3, '0')}`,
          leadId: lead._id,
          technicianId: lead.referredBy._id,
          franchiseId: lead.referredBy.franchiseId || null,
          policyType: lead.policyDetails?.policyType || 'comprehensive',
          rewardAmount: lead.lockedRewardAmount,
          payoutStatus: 'approved_pending_payout',
        });
      }
    }

    const serialized = serializeLeadForClient(lead);
    emitRealtimeEvent({
      event: 'insurance:updated',
      data: { action: 'updated', lead: serialized },
      userIds: [lead.customerId, lead.referredBy?._id || lead.referredBy].filter(Boolean),
      roles: ['admin', 'insurance_sup'],
    });
    if (lead.customerId) {
      if (lead.status === 'policy_issued' && prevStatus !== 'policy_issued') {
        notify({
          userId: lead.customerId,
          title: `Policy Issued (${lead.leadCode})`,
          body: `Your insurance policy for ${lead.vehicleRegNo || 'your vehicle'} has been issued.`,
          category: 'insurance',
          subCategory: 'policy_issued',
          priority: 'high',
          eventKey: 'insurance.policy_issued',
          link: '/account/insurance',
          mobileScreen: 'Insurance',
          entityType: 'insurance',
          entityId: lead._id,
        }).catch(() => {});
      } else if (lead.status === 'quote_shared' || (lead.quotedPremium > 0 && prevStatus !== lead.status)) {
        notify({
          userId: lead.customerId,
          title: `Insurance Quote Ready (${lead.leadCode})`,
          body: `Your quote of ₹${Number(lead.quotedPremium || 0).toLocaleString('en-IN')} is ready for ${lead.vehicleRegNo || 'your vehicle'}.`,
          category: 'insurance',
          subCategory: 'quote_shared',
          priority: 'high',
          eventKey: 'insurance.quote_shared',
          link: '/account/insurance',
          mobileScreen: 'Insurance',
          entityType: 'insurance',
          entityId: lead._id,
        }).catch(() => {});
      } else if (lead.status === 'rejected' && prevStatus !== 'rejected') {
        notify({
          userId: lead.customerId,
          title: `Insurance Request Update (${lead.leadCode})`,
          body: `Your insurance request for ${lead.vehicleRegNo || 'your vehicle'} could not be approved.`,
          category: 'insurance',
          subCategory: 'lead_rejected',
          priority: 'high',
          eventKey: 'insurance.rejected',
          link: '/account/insurance',
          mobileScreen: 'Insurance',
          entityType: 'insurance',
          entityId: lead._id,
        }).catch(() => {});
      }
    }
    if (prevStatus !== 'policy_issued' && lead.status === 'policy_issued') {
      if (lead.referrerRole === 'technician' && lead.referredBy?._id && lead.lockedRewardAmount > 0) {
        notify({
          userId: lead.referredBy._id,
          franchiseId: lead.referredBy.franchiseId || null,
          title: `Referral Reward Earned (${lead.leadCode})`,
          body: `Policy issued! ₹${Number(lead.lockedRewardAmount).toLocaleString('en-IN')} is queued for payout.`,
          category: 'referral',
          subCategory: 'reward_earned',
          priority: 'high',
          eventKey: 'referral.reward_earned',
          link: '/technician-portal/referrals',
          mobileScreen: 'Referrals',
          entityType: 'insurance',
          entityId: lead._id,
        }).catch(() => {});
      }
      notify({
        targetRole: 'admin',
        title: `Policy Issued (${lead.leadCode})`,
        body: `Insurance policy issued for ${lead.vehicleRegNo || lead.customerName || 'customer'}.`,
        category: 'insurance',
        subCategory: 'policy_issued_admin',
        priority: 'normal',
        eventKey: 'insurance.policy_issued_admin',
        link: '/admin-portal/insurance',
        mobileScreen: 'Insurance',
        entityType: 'insurance',
        entityId: lead._id,
      }).catch(() => {});
    }
    return ok(res, 'Insurance lead updated', serialized);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Insurance Supervisor / Admin: Delete an Insurance Lead
router.delete('/insurance/leads/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return fail(res, 'Invalid lead ID', 400);
    }
    const deleted = await InsuranceLead.findByIdAndDelete(id);
    if (!deleted) {
      return fail(res, 'Lead not found', 404);
    }
    emitRealtimeEvent({
      event: 'insurance:updated',
      data: { action: 'deleted', leadId: String(deleted._id) },
      userIds: [deleted.customerId, deleted.referredBy].filter(Boolean),
      roles: ['admin', 'insurance_sup'],
    });
    return ok(res, 'Insurance lead deleted', { id: String(deleted._id) });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Customer Payment Gateway Confirmation for Quoted Insurance Lead
router.post('/insurance/leads/:id/pay', authorizeRoles('customer'), async (req, res) => {
  try {
    const lead = await InsuranceLead.findById(req.params.id);
    if (!lead) return fail(res, 'Insurance request not found', 404);
    if (!customerOwnsLead(req.user, lead)) {
      return fail(res, 'You are not authorized to pay for this insurance request', 403);
    }

    const payableAmount = Number(lead.quotedPremium || lead.policyDetails?.quotedPremium || 0);
    if (payableAmount <= 0) {
      return fail(res, 'Waiting for Insurance Supervisor to confirm your final quote amount', 400);
    }
    if (lead.paymentStatus === 'paid') {
      return ok(res, 'Payment already completed for this insurance request', serializeLeadForClient(lead));
    }

    if (process.env.RAZORPAY_KEY_SECRET) {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return fail(res, 'Verified payment gateway signature is required', 400);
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

    const rawMethod = String(req.body?.paymentMethod || 'UPI').trim();
    const paymentMethod = ALLOWED_PAYMENT_METHODS.has(rawMethod) ? rawMethod : 'UPI';
    const txnId = req.body?.razorpay_payment_id
      ? String(req.body.razorpay_payment_id).trim().slice(0, 80)
      : `PAY-INS-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

    lead.paymentStatus = 'paid';
    lead.paidAmount = payableAmount;
    lead.paymentMethod = paymentMethod;
    lead.paymentTransactionId = txnId;
    lead.paidAt = new Date();
    lead.policyDetails = lead.policyDetails || {};
    lead.policyDetails.finalPremiumPaid = payableAmount;
    if (lead.status !== 'policy_issued') {
      lead.status = 'payment_completed';
    }
    await lead.save();

    const serialized = serializeLeadForClient(lead);
    emitRealtimeEvent({
      event: 'insurance:updated',
      data: { action: 'paid', lead: serialized },
      userIds: [lead.customerId, lead.referredBy].filter(Boolean),
      roles: ['admin', 'insurance_sup'],
    });
    if (lead.customerId) {
      notify({
        userId: lead.customerId,
        title: `Insurance Payment Confirmed (${lead.leadCode})`,
        body: `₹${payableAmount.toLocaleString('en-IN')} received (${txnId}). Your policy copy will be uploaded shortly.`,
        category: 'payment',
        subCategory: 'insurance_paid',
        priority: 'high',
        eventKey: 'insurance.payment_completed',
        link: '/account/insurance',
        mobileScreen: 'Insurance',
        entityType: 'insurance',
        entityId: lead._id,
      }).catch(() => {});
    }
    notify({
      targetRole: 'insurance_sup',
      title: `Action Needed: Upload Policy (${lead.leadCode})`,
      body: `Customer paid ₹${payableAmount.toLocaleString('en-IN')} for ${lead.vehicleRegNo || lead.customerName}. Upload the issued policy PDF.`,
      category: 'insurance',
      subCategory: 'upload_policy_needed',
      priority: 'urgent',
      eventKey: 'insurance.upload_policy_needed',
      link: '/admin-portal/insurance',
      mobileScreen: 'Leads',
      entityType: 'insurance',
      entityId: lead._id,
    }).catch(() => {});
    return ok(
      res,
      `Payment of ₹${payableAmount.toLocaleString('en-IN')} completed. Your Insurance Supervisor will now upload your policy document.`,
      serialized
    );
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Insurance Supervisor Uploads Final Policy Document for Customer
router.post('/insurance/leads/:id/document', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const lead = await InsuranceLead.findById(req.params.id).populate('referredBy', 'role franchiseId');
    if (!lead) return fail(res, 'Insurance lead not found', 404);

    const body = req.body || {};
    const checked = validateUploadedPolicyDoc(body.policyDocument || body);
    if (!checked.valid) {
      return fail(res, checked.message, 400);
    }

    const prevStatus = lead.status;
    lead.docs = lead.docs || {};
    lead.docs.issuedPolicyFileName = checked.fileName;
    lead.docs.issuedPolicyMimeType = checked.mimeType;
    lead.docs.issuedPolicyData = checked.base64Data;
    lead.docs.issuedPolicyUploadedAt = new Date();
    lead.docs.issuedPolicyPdfUrl = `/api/v1/insurance/leads/${lead._id}/document`;

    if (body.policyNumber !== undefined && String(body.policyNumber).trim()) {
      lead.policyNumber = String(body.policyNumber).trim().slice(0, 80);
      lead.policyDetails.policyNumber = lead.policyNumber;
    }
    if (body.insurerName !== undefined && String(body.insurerName).trim()) {
      lead.insurerName = String(body.insurerName).trim().slice(0, 80);
      lead.policyDetails.insurerPartner = lead.insurerName;
    }
    if (body.nextExpiryDate !== undefined && String(body.nextExpiryDate).trim()) {
      lead.nextExpiryDate = String(body.nextExpiryDate).trim().slice(0, 20);
    }
    if (body.quotedPremium !== undefined && Number.isFinite(Number(body.quotedPremium)) && Number(body.quotedPremium) > 0) {
      lead.quotedPremium = Math.round(Number(body.quotedPremium));
      lead.policyDetails.quotedPremium = lead.quotedPremium;
    }
    if (body.ficEarnings !== undefined && Number.isFinite(Number(body.ficEarnings))) {
      lead.ficEarnings = Math.max(0, Math.round(Number(body.ficEarnings)));
      lead.policyDetails.ficEarningsAmount = lead.ficEarnings;
    }

    if (body.markIssued !== false) {
      lead.status = 'policy_issued';
      if (!lead.policyDetails?.issuedAt) {
        lead.policyDetails.issuedAt = new Date();
      }
    }
    lead.assignedSupId = req.user._id;
    await lead.save();

    if (prevStatus !== 'policy_issued' && lead.status === 'policy_issued' && lead.referrerRole === 'technician' && lead.referredBy) {
      const exists = await ReferralRewardLedger.findOne({ leadId: lead._id });
      if (!exists && lead.lockedRewardAmount > 0) {
        const count = await ReferralRewardLedger.countDocuments();
        await ReferralRewardLedger.create({
          rewardCode: `REW-2026-${String(count + 1).padStart(3, '0')}`,
          leadId: lead._id,
          technicianId: lead.referredBy._id,
          franchiseId: lead.referredBy.franchiseId || null,
          policyType: lead.policyDetails?.policyType || 'comprehensive',
          rewardAmount: lead.lockedRewardAmount,
          payoutStatus: 'approved_pending_payout',
        });
      }
    }

    const serialized = serializeLeadForClient(lead);
    emitRealtimeEvent({
      event: 'insurance:updated',
      data: { action: 'document_uploaded', lead: serialized },
      userIds: [lead.customerId, lead.referredBy?._id || lead.referredBy].filter(Boolean),
      roles: ['admin', 'insurance_sup'],
    });
    if (lead.customerId) {
      notify({
        userId: lead.customerId,
        title: `Policy Document Ready (${lead.leadCode})`,
        body: `Your car insurance policy PDF for ${lead.vehicleRegNo || 'your vehicle'} is ready to download.`,
        category: 'insurance',
        subCategory: 'policy_document_ready',
        priority: 'high',
        eventKey: 'insurance.document_ready',
        link: '/account/insurance',
        mobileScreen: 'Insurance',
        entityType: 'insurance',
        entityId: lead._id,
      }).catch(() => {});
    }
    if (prevStatus !== 'policy_issued' && lead.status === 'policy_issued') {
      if (lead.referrerRole === 'technician' && lead.referredBy?._id && lead.lockedRewardAmount > 0) {
        notify({
          userId: lead.referredBy._id,
          franchiseId: lead.referredBy.franchiseId || null,
          title: `Referral Reward Earned (${lead.leadCode})`,
          body: `Policy issued! ₹${Number(lead.lockedRewardAmount).toLocaleString('en-IN')} is queued for payout.`,
          category: 'referral',
          subCategory: 'reward_earned',
          priority: 'high',
          eventKey: 'referral.reward_earned',
          link: '/technician-portal/referrals',
          mobileScreen: 'Referrals',
          entityType: 'insurance',
          entityId: lead._id,
        }).catch(() => {});
      }
      notify({
        targetRole: 'admin',
        title: `Policy Issued (${lead.leadCode})`,
        body: `Policy PDF uploaded for ${lead.vehicleRegNo || lead.customerName || 'customer'}.`,
        category: 'insurance',
        subCategory: 'policy_issued_admin',
        priority: 'normal',
        eventKey: 'insurance.policy_issued_admin',
        link: '/admin-portal/insurance',
        mobileScreen: 'Insurance',
        entityType: 'insurance',
        entityId: lead._id,
      }).catch(() => {});
    }
    return ok(res, 'Policy document uploaded and available for customer download', serialized);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Authenticated Policy Document Download (Customer owns lead, or Insurance Supervisor / Admin)
router.get('/insurance/leads/:id/document', async (req, res) => {
  try {
    const lead = await InsuranceLead.findById(req.params.id);
    if (!lead) return fail(res, 'Insurance policy record not found', 404);

    const isStaff = req.user.role === 'insurance_sup' || req.user.role === 'admin';
    if (!isStaff && !customerOwnsLead(req.user, lead)) {
      return fail(res, 'You are not authorized to download this policy document', 403);
    }

    const uploadedBase64 = lead.docs?.issuedPolicyData;
    if (uploadedBase64) {
      const fileName = sanitizePolicyFilename(
        lead.docs?.issuedPolicyFileName,
        `${lead.vehicleRegNo || 'CAR'}_Insurance_Policy.pdf`
      );
      const mimeType = lead.docs?.issuedPolicyMimeType || 'application/pdf';
      const buffer = Buffer.from(uploadedBase64, 'base64');
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.send(buffer);
    }

    if (lead.status !== 'policy_issued') {
      return fail(res, 'Your car insurance policy document has not been uploaded yet', 404);
    }

    const fallbackName = sanitizePolicyFilename(`${lead.vehicleRegNo || 'CAR'}_Insurance_Policy.pdf`);
    const pdfBuffer = buildFallbackPolicyPdfBuffer(lead);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fallbackName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(pdfBuffer);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/technician/referral-earnings', authorizeRoles('technician'), async (req, res) => {
  try {
    const ledger = await ReferralRewardLedger.find({ technicianId: req.user._id })
      .populate('leadId', 'leadCode vehicleRegNo customerName status')
      .sort({ createdAt: -1 });
    return ok(res, 'Technician referral earnings fetched', ledger);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Car-Model Reference Insurance Policies
router.get('/insurance/car-model-policies', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const policies = await CarModelInsurancePolicy.find().sort({ updatedAt: -1 });
    return ok(res, 'Car-model policies fetched', policies);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

function pickFields(body, allowed) {
  const out = {};
  for (const key of allowed) {
    if (body && body[key] !== undefined) out[key] = body[key];
  }
  return out;
}

const CAR_MODEL_POLICY_FIELDS = ['brand', 'make', 'carType', 'vehicleClass', 'model', 'fuelType', 'coverageType', 'planName', 'insurerName', 'quotedAmount', 'indicativePremiumMin', 'indicativePremiumMax', 'idvDefault', 'addOns', 'features', 'description', 'isActive', 'isPublished'];
const APPLICATION_UPDATE_FIELDS = ['status', 'notes', 'assignedSupId', 'quotedAmount', 'followUpDate', 'remarks'];
const CATALOG_PLAN_FIELDS = ['insurerName', 'planTitle', 'planCategory', 'brand', 'carType', 'model', 'fuelType', 'indicativeAmount', 'idvRange', 'coverageDetails', 'addOns', 'features', 'cashlessGarages', 'claimSettlementRatio', 'showOnLanding', 'isActive'];

router.post('/insurance/car-model-policies', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const created = await CarModelInsurancePolicy.create({ ...pickFields(req.body, CAR_MODEL_POLICY_FIELDS), updatedBy: req.user._id });
    return ok(res, 'Car-model policy created', created, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/insurance/car-model-policies/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const updated = await CarModelInsurancePolicy.findByIdAndUpdate(
      req.params.id,
      { ...pickFields(req.body, CAR_MODEL_POLICY_FIELDS), updatedBy: req.user._id },
      { new: true }
    );
    return ok(res, 'Car-model policy updated', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.delete('/insurance/car-model-policies/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    await CarModelInsurancePolicy.findByIdAndDelete(req.params.id);
    return ok(res, 'Car-model policy deleted');
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Insurance Earnings Summary
router.get('/insurance/earnings-summary', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const [issuedLeads, ledger] = await Promise.all([
      InsuranceLead.find({ status: 'policy_issued' }).sort({ updatedAt: -1 }),
      ReferralRewardLedger.find(),
    ]);
    const totalPremiumFacilitated = issuedLeads.reduce((s, l) => s + (l.policyDetails?.finalPremiumPaid || l.policyDetails?.quotedPremium || 0), 0);
    const grossEarnings = issuedLeads.reduce((s, l) => s + (l.policyDetails?.ficEarningsAmount || 850), 0);
    const referralIncentivesCommitted = ledger.reduce((s, r) => s + (r.rewardAmount || 0), 0);
    const netRevenue = grossEarnings - referralIncentivesCommitted;

    return ok(res, 'Insurance earnings summary fetched', {
      totalPremiumFacilitated,
      grossEarnings,
      referralIncentivesCommitted,
      netRevenue,
      issuedLeads,
    });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Insurance Supervisor Reports to Admin
router.get('/insurance/admin-reports', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const reports = await InsuranceSupervisorReport.find()
      .populate('supervisorId', 'name')
      .sort({ createdAt: -1 });
    return ok(res, 'Insurance reports fetched', reports);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/insurance/admin-reports', authorizeRoles('insurance_sup'), async (req, res) => {
  try {
    const count = await InsuranceSupervisorReport.countDocuments();
    const body = req.body || {};
    const report = await InsuranceSupervisorReport.create({
      reportDate: body.reportDate || new Date().toISOString().slice(0, 10),
      title: String(body.title || '').trim().slice(0, 160),
      summary: String(body.summary || body.notes || '').trim().slice(0, 2000),
      metrics: body.metrics && typeof body.metrics === 'object' ? body.metrics : {},
      issuesFlagged: String(body.issuesFlagged || '').trim().slice(0, 1000),
      reportCode: `ISR-2026-${String(count + 1).padStart(3, '0')}`,
      supervisorId: req.user._id,
      status: 'submitted',
    });
    emitRealtimeEvent({
      event: 'insurance:updated',
      data: { action: 'report_created', report },
      roles: ['admin', 'insurance_sup'],
    });
    return ok(res, 'Insurance report submitted to Main Admin', report, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Insurance Supervisor: Customer Policy Applications
router.get('/insurance/applications', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const apps = await InsurancePolicyApplication.find().sort({ createdAt: -1 });
    return ok(res, 'Policy applications fetched', apps);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/insurance/applications/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const updated = await InsurancePolicyApplication.findByIdAndUpdate(
      req.params.id,
      pickFields(req.body, APPLICATION_UPDATE_FIELDS),
      { new: true }
    );
    if (!updated) return fail(res, 'Application not found', 404);
    emitRealtimeEvent({
      event: 'insurance:updated',
      data: { action: 'application_updated', application: updated },
      userIds: [updated.customerId].filter(Boolean),
      roles: ['admin', 'insurance_sup'],
    });
    return ok(res, 'Application updated', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Multi-Insurer Catalog Plans CRUD (Insurance Supervisor & Admin)
router.get('/insurance/catalog-plans', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const plans = await InsuranceCatalogPlan.find().sort({ updatedAt: -1 });
    return ok(res, 'Catalog plans fetched', plans);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/insurance/catalog-plans', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const count = await InsuranceCatalogPlan.countDocuments();
    const created = await InsuranceCatalogPlan.create({
      ...pickFields(req.body, CATALOG_PLAN_FIELDS),
      planCode: `INS-PLAN-${String(count + 1).padStart(3, '0')}`,
      createdBy: req.user._id,
    });
    return ok(res, 'Catalog plan created', created, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/insurance/catalog-plans/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const updated = await InsuranceCatalogPlan.findByIdAndUpdate(
      req.params.id,
      pickFields(req.body, CATALOG_PLAN_FIELDS),
      { new: true }
    );
    return ok(res, 'Catalog plan updated', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/insurance/catalog-plans/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const updated = await InsuranceCatalogPlan.findByIdAndUpdate(
      req.params.id,
      pickFields(req.body, CATALOG_PLAN_FIELDS),
      { new: true }
    );
    return ok(res, 'Catalog plan toggled', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
