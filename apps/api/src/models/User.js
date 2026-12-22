import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    avatarUrl: { type: String, default: '' },
    role: {
      type: String,
      enum: ['admin', 'franchise_owner', 'service_sup', 'insurance_sup', 'technician', 'customer'],
      required: true,
    },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', default: null },
    recruitedBy: { type: String, enum: ['franchise_owner', 'admin', null], default: null },
    skills: [{ type: String }],
    payoutUpiId: { type: String, default: '' },
    referralCode: { type: String, unique: true, sparse: true },
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    referredByCode: { type: String, default: '' },
    city: { type: String, default: '', trim: true },
    pincode: { type: String, default: '', trim: true },
    primaryVehicle: {
      regNumber: { type: String, default: '', uppercase: true, trim: true },
      fuelType: { type: String, default: '' },
    },
    assignedZone: { type: String, default: '', trim: true },
    assignedPincodes: [{ type: String, trim: true }],
    employeeCode: { type: String, default: '', trim: true },
    designation: { type: String, default: '', trim: true },
    dob: { type: String, default: '', trim: true },
    gender: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    employmentType: { type: String, default: 'Full-Time', trim: true },
    workShift: { type: String, default: 'General (9 AM - 6 PM)', trim: true },
    joiningDate: { type: String, default: '', trim: true },
    experienceYears: { type: Number, default: 0 },
    idProofType: { type: String, default: '', trim: true },
    idProofNumber: { type: String, default: '', uppercase: true, trim: true },
    drivingLicenseNo: { type: String, default: '', uppercase: true, trim: true },
    irdaiLicenseNo: { type: String, default: '', uppercase: true, trim: true },
    reportingManager: { type: String, default: '', trim: true },
    emergencyContact: {
      name: { type: String, default: '', trim: true },
      relation: { type: String, default: '', trim: true },
      phone: { type: String, default: '', trim: true },
    },
    altPhone: { type: String, default: '', trim: true },
    passwordUpdatedAt: { type: Date, default: null },
    isOnDuty: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    notificationPreferences: {
      pushEnabled: { type: Boolean, default: true },
      categories: {
        alert: { type: Boolean, default: true },
        approval: { type: Boolean, default: true },
        service: { type: Boolean, default: true },
        insurance: { type: Boolean, default: true },
        payout: { type: Boolean, default: true },
        notice: { type: Boolean, default: true },
      },
    },
    pushTokens: [
      {
        token: { type: String, required: true, trim: true },
        platform: { type: String, enum: ['android', 'ios', 'web'], default: 'android' },
        app: {
          type: String,
          enum: ['service_sup', 'insurance_sup', 'franchise', 'customer'],
          default: 'service_sup',
        },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'dismissed'],
      default: 'active',
    },
    statusReason: { type: String, default: '', trim: true },
    statusUpdatedAt: { type: Date, default: null },
    statusUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
