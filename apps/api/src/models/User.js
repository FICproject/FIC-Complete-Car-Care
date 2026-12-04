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
    assignedZone: { type: String, default: '' },
    isOnDuty: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
