import mongoose from 'mongoose';

const platformSettingsSchema = new mongoose.Schema(
  {
    singletonKey: { type: String, default: 'global_config', unique: true },
    settlementHoldDays: { type: Number, min: 2, max: 3, default: 3 },
    defaultCommissionRate: { type: Number, min: 0, max: 100, default: 10 },
    autoPayoutEnabled: { type: Boolean, default: false },
    techReferralConfig: {
      isEnabled: { type: Boolean, default: true },
      rewardMode: { type: String, enum: ['fixed', 'tiered_by_policy'], default: 'fixed' },
      fixedAmount: { type: Number, default: 300 },
      tieredAmounts: {
        comprehensive: { type: Number, default: 400 },
        standaloneOd: { type: Number, default: 250 },
        thirdParty: { type: Number, default: 150 },
      },
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      updatedAt: { type: Date, default: Date.now },
    },
  },
  { timestamps: true }
);

export const PlatformSettings = mongoose.model('PlatformSettings', platformSettingsSchema);
