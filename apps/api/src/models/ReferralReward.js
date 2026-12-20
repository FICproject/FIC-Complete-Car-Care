import mongoose from 'mongoose';

const referralRewardSchema = new mongoose.Schema(
  {
    referrerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    referredUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    referralCode: { type: String, trim: true },
    rewardAmount: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'credited', 'expired'], default: 'pending' },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

export const ReferralReward =
  mongoose.models.ReferralReward || mongoose.model('ReferralReward', referralRewardSchema);
