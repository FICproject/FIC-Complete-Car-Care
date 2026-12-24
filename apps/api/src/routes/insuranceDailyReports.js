import express from 'express';
import mongoose from 'mongoose';
import { InsuranceDailyReport } from '../models/InsuranceDailyReport.js';
import { InsuranceLead } from '../models/InsuranceLead.js';
import { ReferralReward } from '../models/ReferralReward.js';
import { verifyJWT, authorizeRoles } from '../middleware/auth.js';
import { notify } from '../services/notificationService.js';
const ok = (res, message, data = null, status = 200) => res.status(status).json({ success: true, message, data });
const fail = (res, message, status = 400) => res.status(status).json({ success: false, message });

const router = express.Router();
router.use(verifyJWT);

function getLocalDayBounds(dateStr) {
  const [y, m, d] = String(dateStr || '').split('-').map(Number);
  if (!y || !m || !d) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { start, end };
  }
  const start = new Date(y, m - 1, d, 0, 0, 0, 0);
  const end = new Date(y, m - 1, d, 23, 59, 59, 999);
  return { start, end };
}

async function computeDailyMetrics(dateStr) {
  const { start, end } = getLocalDayBounds(dateStr);
  const dateFilter = { $gte: start, $lte: end };

  const [leads, rewards] = await Promise.all([
    InsuranceLead.find({
      $or: [{ createdAt: dateFilter }, { updatedAt: dateFilter }],
    }).lean(),
    ReferralReward.find({
      $or: [{ createdAt: dateFilter }, { updatedAt: dateFilter }],
    }).lean(),
  ]);

  const leadsHandled = leads.length;
  const quotesShared = leads.filter((l) =>
    ['quote_shared', 'payment_completed', 'policy_issued'].includes(l.stage) || Number(l.quotedPremium || 0) > 0
  ).length;
  const issuedLeads = leads.filter((l) => l.stage === 'policy_issued');
  const policiesIssued = issuedLeads.length;
  const totalPremium = issuedLeads.reduce((sum, l) => sum + Number(l.policyDetails?.finalPremium || l.quotedPremium || 0), 0);
  const ficEarnings = issuedLeads.reduce(
    (sum, l) => sum + Number(l.policyDetails?.commissionEarned || Math.round(Number(l.policyDetails?.finalPremium || l.quotedPremium || 0) * 0.12)),
    0
  );
  const referralPayouts = rewards
    .filter((r) => r.status === 'paid' || r.status === 'approved')
    .reduce((sum, r) => sum + Number(r.rewardAmount || 0), 0);
  const netEarnings = ficEarnings - referralPayouts;

  return {
    leadsHandled,
    quotesShared,
    policiesIssued,
    claimsAssisted: 0,
    cashlessClaims: 0,
    expiringSoon: 0,
    totalPremium,
    ficEarnings,
    referralPayouts,
    netEarnings,
  };
}

router.get('/metrics', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const dateStr = req.query.date || new Date().toISOString().slice(0, 10);
    const metrics = await computeDailyMetrics(dateStr);
    return ok(res, 'Daily metrics calculated', metrics);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/', authorizeRoles('insurance_sup'), async (req, res) => {
  try {
    const { deskStatus, dailySummary, issuesNeeded } = req.body || {};
    const now = new Date();
    const fallbackDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const reportDate = req.body?.reportDate || fallbackDate;

    const metrics = await computeDailyMetrics(reportDate);
    const existing = await InsuranceDailyReport.findOne({ supervisorId: req.user._id, reportDate });
    const count = await InsuranceDailyReport.countDocuments();
    const reportCode = existing?.reportCode || `IDR-${1001 + count}`;

    const doc = await InsuranceDailyReport.findOneAndUpdate(
      { supervisorId: req.user._id, reportDate },
      {
        $set: {
          reportCode,
          supervisorId: req.user._id,
          supervisorName: req.user.name || 'Insurance Supervisor',
          reportDate,
          deskStatus: deskStatus || 'On Track',
          ...metrics,
          dailySummary: dailySummary || '',
          issuesNeeded: issuesNeeded || '',
          status: 'Submitted',
          submittedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    notify({
      targetRole: 'admin',
      title: `Daily Insurance Report (${doc.reportCode})`,
      body: `${doc.supervisorName} submitted the report for ${doc.reportDate} (${doc.policiesIssued || 0} policies issued).`,
      category: 'report',
      subCategory: 'insurance_daily_report',
      priority: 'normal',
      eventKey: 'report.insurance_daily_submitted',
      link: '/admin-portal/reports',
      mobileScreen: 'Reports',
      entityType: 'report',
      entityId: doc._id,
      dedupeKey: `idr:${doc._id}:${doc.reportDate}`,
    }).catch(() => {});

    return ok(res, 'Daily report submitted to Main Admin', doc, existing ? 200 : 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const filter = req.user.role === 'insurance_sup' ? { supervisorId: req.user._id } : {};
    const reports = await InsuranceDailyReport.find(filter).sort({ reportDate: -1, submittedAt: -1 }).lean();
    return ok(res, 'Daily reports fetched', reports);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/supervisor/:supervisorId', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    if (req.user.role === 'insurance_sup' && String(req.user._id) !== String(req.params.supervisorId)) {
      return fail(res, 'Unauthorized', 403);
    }
    const reports = await InsuranceDailyReport.find({ supervisorId: req.params.supervisorId })
      .sort({ reportDate: -1, submittedAt: -1 })
      .lean();
    return ok(res, 'Supervisor daily reports fetched', reports);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/:id', authorizeRoles('insurance_sup', 'admin'), async (req, res) => {
  try {
    const report = await InsuranceDailyReport.findById(req.params.id).lean();
    if (!report) return fail(res, 'Report not found', 404);
    if (req.user.role === 'insurance_sup' && String(report.supervisorId) !== String(req.user._id)) {
      return fail(res, 'Unauthorized', 403);
    }
    return ok(res, 'Daily report fetched', report);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/:id/review', authorizeRoles('admin'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return fail(res, 'Invalid report ID', 400);
    }
    const adminReviewNotes = String(req.body?.adminReviewNotes || '').trim().slice(0, 1000);
    const report = await InsuranceDailyReport.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: 'Reviewed',
          adminReviewNotes,
          reviewedAt: new Date(),
          reviewedBy: req.user.name || 'Main Admin',
        },
      },
      { new: true }
    );
    if (!report) return fail(res, 'Report not found', 404);
    if (report.supervisorId) {
      notify({
        userId: report.supervisorId,
        title: `Daily Report Reviewed (${report.reportCode})`,
        body: `Main Admin reviewed your report for ${report.reportDate}.`,
        category: 'report',
        subCategory: 'insurance_daily_reviewed',
        priority: 'normal',
        eventKey: 'report.insurance_daily_reviewed',
        link: '/admin-portal/reports',
        mobileScreen: 'Reports',
        entityType: 'report',
        entityId: report._id,
      }).catch(() => {});
    }
    return ok(res, 'Daily report marked as Reviewed', report);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
