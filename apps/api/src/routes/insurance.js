import express from 'express';
import { InsuranceLead } from '../models/InsuranceLead.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { ReferralRewardLedger } from '../models/ReferralRewardLedger.js';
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

export default router;
