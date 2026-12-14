import mongoose from 'mongoose';

const insuranceSupervisorReportSchema = new mongoose.Schema(
  {
    reportCode: { type: String, required: true, unique: true },
    reportType: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'daily' },
    reportDate: { type: String, required: true },
    shiftSlot: { type: String, default: 'Full Day (09:30–18:30)' },
    hubZone: { type: String, default: 'Bengaluru Metro' },
    deskHealth: {
      type: String,
      enum: ['on_track', 'attention_needed', 'critical'],
      default: 'on_track',
    },
    topPartnerInsurer: { type: String, default: '' },
    supervisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    metrics: {
      leadsReceived: { type: Number, default: 0 },
      otpCallsCompleted: { type: Number, default: 0 },
      quotesSent: { type: Number, default: 0 },
      policiesIssued: { type: Number, default: 0 },
      claimsHandled: { type: Number, default: 0 },
      cashlessClaims: { type: Number, default: 0 },
      reimbursementClaims: { type: Number, default: 0 },
      serviceCrossLeadsContacted: { type: Number, default: 0 },
      lapsedInspectionsPending: { type: Number, default: 0 },
      totalPremiumVolume: { type: Number, default: 0 },
      grossEarnings: { type: Number, default: 0 },
      referralRewardsCommitted: { type: Number, default: 0 },
      netEarnings: { type: Number, default: 0 },
    },
    bottleneckTags: [{ type: String }],
    highlights: { type: String, default: '' },
    adminActionRequired: { type: String, default: '' },
    urgentAdminReview: { type: Boolean, default: false },
    nextDayPlan: { type: String, default: '' },
    supervisorNotes: { type: String, default: '' },
    status: { type: String, enum: ['submitted', 'acknowledged'], default: 'submitted' },
    adminRemarks: { type: String, default: '' },
  },
  { timestamps: true }
);

export const InsuranceSupervisorReport = mongoose.model('InsuranceSupervisorReport', insuranceSupervisorReportSchema);
