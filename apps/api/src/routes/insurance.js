import express from 'express';
import { InsuranceLead } from '../models/InsuranceLead.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { ReferralRewardLedger } from '../models/ReferralRewardLedger.js';
import { CarModelInsurancePolicy } from '../models/CarModelInsurancePolicy.js';
import { InsuranceSupervisorReport } from '../models/InsuranceSupervisorReport.js';
import { VehicleMasterCatalog } from '../models/VehicleMasterCatalog.js';
import { InsurancePolicyApplication } from '../models/InsurancePolicyApplication.js';
import { InsuranceCatalogPlan } from '../models/InsuranceCatalogPlan.js';
import { ok, fail, verifyJWT, authorizeRoles } from '../middleware/auth.js';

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

    return ok(res, 'Insurance application submitted successfully', application, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.use(verifyJWT);

router.get('/insurance/leads', async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'customer' || req.user.role === 'technician' || req.user.role === 'franchise_owner') {
      filter = { $or: [{ referredBy: req.user._id }, { customerId: req.user._id }] };
    }
    const leads = await InsuranceLead.find(filter)
      .populate('referredBy', 'name role phone')
      .sort({ createdAt: -1 });
    return ok(res, 'Insurance leads fetched', leads);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/insurance/leads', async (req, res) => {
  try {
    const { customerName, customerPhone, vehicleRegNo, inquiryType, recordCategory, policyType, notes, claimDetails } = req.body;
    if (!customerName || !customerPhone || !vehicleRegNo) return fail(res, 'Name, Phone and Car Reg No. are required');

    let lockedRewardAmount = 0;
    if (req.user.role === 'technician') {
      const settings = await PlatformSettings.findOne({ singletonKey: 'global_config' });
      const cfg = settings?.techReferralConfig;
      if (cfg?.isEnabled !== false) {
        if (cfg?.rewardMode === 'tiered_by_policy') {
          const pType = policyType || 'comprehensive';
          lockedRewardAmount = pType === 'third_party' ? (cfg.tieredAmounts?.thirdParty || 150) : pType === 'standalone_od' ? (cfg.tieredAmounts?.standaloneOd || 250) : (cfg.tieredAmounts?.comprehensive || 400);
        } else {
          lockedRewardAmount = cfg?.fixedAmount || 300;
        }
      }
    }

    const count = await InsuranceLead.countDocuments();
    const lead = await InsuranceLead.create({
      leadCode: `INS-${520 + count}`,
      recordCategory: recordCategory || 'policy_enquiry',
      referredBy: req.user._id,
      referrerRole: req.user.role,
      lockedRewardAmount,
      customerId: req.user.role === 'customer' ? req.user._id : null,
      customerName,
      customerPhone,
      vehicleRegNo,
      inquiryType: inquiryType || 'Renewal',
      policyDetails: { policyType: policyType || 'comprehensive' },
      claimDetails: claimDetails || {},
      notes: notes || '',
      status: 'new',
    });

    return ok(res, 'Insurance lead/referral submitted', lead, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/insurance/leads/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const lead = await InsuranceLead.findById(req.params.id).populate('referredBy', 'role franchiseId');
    if (!lead) return fail(res, 'Lead not found', 404);

    const prevStatus = lead.status;
    Object.assign(lead, req.body);
    lead.assignedSupId = req.user._id;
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

    return ok(res, 'Insurance lead updated', lead);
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

router.post('/insurance/car-model-policies', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const created = await CarModelInsurancePolicy.create({ ...req.body, updatedBy: req.user._id });
    return ok(res, 'Car-model policy created', created, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/insurance/car-model-policies/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const updated = await CarModelInsurancePolicy.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedBy: req.user._id },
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
    const report = await InsuranceSupervisorReport.create({
      ...req.body,
      reportCode: `ISR-2026-${String(count + 1).padStart(3, '0')}`,
      supervisorId: req.user._id,
      status: 'submitted',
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
    const updated = await InsurancePolicyApplication.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return fail(res, 'Application not found', 404);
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
      ...req.body,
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
    const updated = await InsuranceCatalogPlan.findByIdAndUpdate(req.params.id, req.body, { new: true });
    return ok(res, 'Catalog plan updated', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/insurance/catalog-plans/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const updated = await InsuranceCatalogPlan.findByIdAndUpdate(req.params.id, req.body, { new: true });
    return ok(res, 'Catalog plan toggled', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
