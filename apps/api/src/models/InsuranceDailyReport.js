import mongoose from 'mongoose';

const insuranceDailyReportSchema = new mongoose.Schema(
  {
    reportCode: { type: String, required: true, unique: true },
    supervisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    supervisorName: { type: String, required: true },
    reportDate: { type: String, required: true }, // YYYY-MM-DD local date
    deskStatus: { type: String, enum: ['On Track', 'Needs Attention', 'Urgent', 'Available'], default: 'On Track' },
    leadsHandled: { type: Number, default: 0 },
    quotesShared: { type: Number, default: 0 },
    policiesIssued: { type: Number, default: 0 },
    claimsAssisted: { type: Number, default: 0 },
    cashlessClaims: { type: Number, default: 0 },
    expiringSoon: { type: Number, default: 0 },
    totalPremium: { type: Number, default: 0 },
    ficEarnings: { type: Number, default: 0 },
    referralPayouts: { type: Number, default: 0 },
    netEarnings: { type: Number, default: 0 },
    dailySummary: { type: String, default: '' },
    issuesNeeded: { type: String, default: '' },
    status: { type: String, enum: ['Submitted', 'Reviewed'], default: 'Submitted' },
    adminReviewNotes: { type: String, default: '' },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: String, default: '' },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

insuranceDailyReportSchema.index({ supervisorId: 1, reportDate: 1 }, { unique: true });

export const InsuranceDailyReport = mongoose.model('InsuranceDailyReport', insuranceDailyReportSchema);
