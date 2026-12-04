import mongoose from 'mongoose';

const supervisorReportSchema = new mongoose.Schema(
  {
    reportCode: { type: String, required: true, unique: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    supervisorRole: { type: String, default: 'service_sup' },
    targetType: { type: String, enum: ['booking', 'technician', 'franchise'], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    targetLabel: { type: String, default: '' },
    issueCategory: { type: String, required: true },
    description: { type: String, required: true },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
    adminDirective: { type: String, default: '' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export const SupervisorReport = mongoose.model('SupervisorReport', supervisorReportSchema);
