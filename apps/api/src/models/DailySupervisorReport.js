import mongoose from 'mongoose';

const dailySupervisorReportSchema = new mongoose.Schema(
  {
    reportCode: { type: String, required: true, unique: true },
    reportDate: { type: String, required: true },
    shiftSlot: { type: String, default: 'Full Day (09:00–19:00)' },
    hubScope: { type: String, default: 'All Assigned Hubs' },
    slaHealth: {
      type: String,
      enum: ['on_track', 'attention_needed', 'critical'],
      default: 'on_track',
    },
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
      procurementVerified: { type: Number, default: 0 },
      techniciansOnDuty: { type: Number, default: 0 },
      completedRevenue: { type: Number, default: 0 },
      pendingRevenue: { type: Number, default: 0 },
    },
    bottleneckTags: [{ type: String }],
    priorityGarage: { type: String, default: '' },
    pendingBreakdown: [
      {
        bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceBooking' },
        bookingCode: String,
        delayReasonCode: String,
        delayRemarks: String,
      },
    ],
    highlights: { type: String, default: '' },
    adminActionRequired: { type: String, default: '' },
    urgentAdminReview: { type: Boolean, default: false },
    nextShiftHandover: { type: String, default: '' },
    supervisorNotes: { type: String, default: '' },
    status: { type: String, enum: ['submitted', 'reviewed_by_admin'], default: 'submitted' },
    adminRemarks: { type: String, default: '' },
  },
  { timestamps: true }
);

export const DailySupervisorReport = mongoose.model('DailySupervisorReport', dailySupervisorReportSchema);
