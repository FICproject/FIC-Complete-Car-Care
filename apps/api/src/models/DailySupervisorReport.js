import mongoose from 'mongoose';

const dailySupervisorReportSchema = new mongoose.Schema(
  {
    reportCode: { type: String, required: true, unique: true },
    reportDate: { type: String, required: true },
    supervisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    metrics: {
      totalBookings: { type: Number, default: 0 },
      completedCount: { type: Number, default: 0 },
      pendingCount: { type: Number, default: 0 },
      delayedCount: { type: Number, default: 0 },
      queriesRaised: { type: Number, default: 0 },
      queriesResolved: { type: Number, default: 0 },
      qcApproved: { type: Number, default: 0 },
      qcRework: { type: Number, default: 0 },
      completedRevenue: { type: Number, default: 0 },
      pendingRevenue: { type: Number, default: 0 },
    },
    pendingBreakdown: [
      {
        bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceBooking' },
        bookingCode: String,
        delayReasonCode: String,
        delayRemarks: String,
      },
    ],
    supervisorNotes: { type: String, default: '' },
    status: { type: String, enum: ['submitted', 'reviewed_by_admin'], default: 'submitted' },
    adminRemarks: { type: String, default: '' },
  },
  { timestamps: true }
);

export const DailySupervisorReport = mongoose.model('DailySupervisorReport', dailySupervisorReportSchema);
