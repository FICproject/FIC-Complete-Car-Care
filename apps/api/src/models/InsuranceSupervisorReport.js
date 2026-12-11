import mongoose from 'mongoose';

const insuranceSupervisorReportSchema = new mongoose.Schema(
  {
    reportCode: { type: String, required: true, unique: true },
    reportType: { type: String, enum: ['daily', 'monthly'], default: 'daily' },
    reportDate: { type: String, required: true },
    supervisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    metrics: {
      leadsReceived: { type: Number, default: 0 },
      quotesSent: { type: Number, default: 0 },
      policiesIssued: { type: Number, default: 0 },
      claimsHandled: { type: Number, default: 0 },
      totalPremiumVolume: { type: Number, default: 0 },
      grossEarnings: { type: Number, default: 0 },
      referralRewardsCommitted: { type: Number, default: 0 },
      netEarnings: { type: Number, default: 0 },
    },
    supervisorNotes: { type: String, default: '' },
    status: { type: String, enum: ['submitted', 'acknowledged'], default: 'submitted' },
    adminRemarks: { type: String, default: '' },
  },
  { timestamps: true }
);

export const InsuranceSupervisorReport = mongoose.model('InsuranceSupervisorReport', insuranceSupervisorReportSchema);
