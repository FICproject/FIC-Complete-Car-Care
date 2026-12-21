import mongoose from 'mongoose';

const membershipPlanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    duration: { type: Number, required: true, min: 1 },
    durationUnit: { type: String, enum: ['months', 'days', 'years'], default: 'months' },
    benefits: { type: [String], default: [] },
    serviceCredits: {
      exteriorWash: { type: Number, default: 0, min: 0 },
      interiorCleaning: { type: Number, default: 0, min: 0 },
    },
    eligibleServices: { type: [String], default: [] },
    priorityBooking: { type: Boolean, default: false },
    termsAndConditions: { type: String, default: 'Valid at all participating CCCP hubs for the registered vehicle.' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

const membershipSchema = new mongoose.Schema(
  {
    membershipId: { type: String, required: true, unique: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: 'MembershipPlan', required: true },
    planSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    vehicleSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    purchaseDate: { type: Date, default: Date.now },
    activationDate: { type: Date, default: Date.now },
    expiryDate: { type: Date, required: true },
    totalCredits: {
      exteriorWash: { type: Number, default: 0 },
      interiorCleaning: { type: Number, default: 0 },
    },
    usedCredits: {
      exteriorWash: { type: Number, default: 0 },
      interiorCleaning: { type: Number, default: 0 },
    },
    reservedCredits: {
      exteriorWash: { type: Number, default: 0 },
      interiorCleaning: { type: Number, default: 0 },
    },
    remainingCredits: {
      exteriorWash: { type: Number, default: 0 },
      interiorCleaning: { type: Number, default: 0 },
    },
    paymentTransactionId: { type: String, default: '', index: true },
    qrTokenReference: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ['Pending Payment', 'Active', 'Expired', 'Exhausted', 'Cancelled', 'Suspended'],
      default: 'Active',
      index: true,
    },
    statusReason: { type: String, default: '' },
  },
  { timestamps: true }
);

const membershipBookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
    membershipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Membership', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    serviceId: { type: String, default: '' },
    serviceName: { type: String, required: true },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', required: true, index: true },
    technicianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    supervisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    serviceCategory: { type: String, default: 'Car Wash' },
    creditCategory: { type: String, enum: ['exteriorWash', 'interiorCleaning'], required: true },
    creditsRequired: { type: Number, default: 1, min: 1 },
    bookingDate: { type: Date, default: Date.now },
    scheduledDate: { type: String, default: '' },
    bookingStatus: {
      type: String,
      enum: ['Pending', 'Assigned', 'In Progress', 'Pending Supervisor Approval', 'Completed', 'Rejected', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    completionEvidence: {
      notes: { type: String, default: '' },
      photos: { type: [String], default: [] },
      submittedAt: { type: Date },
    },
    supervisorApproval: {
      status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
      reason: { type: String, default: '' },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reviewedAt: { type: Date },
    },
  },
  { timestamps: true }
);

const membershipRedemptionSchema = new mongoose.Schema(
  {
    redemptionId: { type: String, required: true, unique: true },
    membershipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Membership', required: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'MembershipBooking', required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', required: true },
    technicianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    supervisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    serviceId: { type: String, default: '' },
    creditCategory: { type: String, enum: ['exteriorWash', 'interiorCleaning'], required: true },
    creditsDeducted: { type: Number, default: 1 },
    previousBalance: { type: Number, required: true },
    newBalance: { type: Number, required: true },
    approvedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const MembershipPlan = mongoose.model('MembershipPlan', membershipPlanSchema);
export const Membership = mongoose.model('Membership', membershipSchema);
export const MembershipBooking = mongoose.model('MembershipBooking', membershipBookingSchema);
export const MembershipRedemption = mongoose.model('MembershipRedemption', membershipRedemptionSchema);
