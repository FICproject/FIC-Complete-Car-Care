import mongoose from 'mongoose';

const supportTicketSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ['open', 'in_review', 'resolved'], default: 'open' },
    adminReply: { type: String, default: '' },
  },
  { timestamps: true }
);

const reviewSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceBooking', required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, default: '' },
  },
  { timestamps: true }
);

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorRole: { type: String },
    action: { type: String, required: true },
    entityType: { type: String },
    entityId: { type: String },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    targetRole: {
      type: String,
      enum: [
        'admin',
        'service_sup',
        'insurance_sup',
        'franchise_owner',
        'technician',
        'customer',
        'all_supervisors',
        'all',
        null,
      ],
      default: null,
      index: true,
    },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', default: null, index: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    senderName: { type: String, default: 'FIC Operations' },
    senderRole: { type: String, default: 'system' },
    category: {
      type: String,
      enum: ['alert', 'approval', 'service', 'insurance', 'payout', 'notice'],
      default: 'notice',
      index: true,
    },
    subCategory: { type: String, default: '', trim: true },
    priority: { type: String, enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' },
    isCritical: { type: Boolean, default: false },
    eventKey: { type: String, default: '', trim: true },
    dedupeKey: { type: String, default: '', index: true },
    entityType: { type: String, default: '', trim: true },
    entityId: { type: String, default: '', trim: true },
    title: { type: String, required: true, maxlength: 140 },
    body: { type: String, required: true, maxlength: 600 },
    actionPath: { type: String, default: '' },
    mobileScreen: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    isRead: { type: Boolean, default: false },
    readBy: [{ type: String }],
    dismissedBy: [{ type: String }],
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ targetRole: 1, userId: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);
export const Review = mongoose.model('Review', reviewSchema);
export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export const Notification = mongoose.model('Notification', notificationSchema);
