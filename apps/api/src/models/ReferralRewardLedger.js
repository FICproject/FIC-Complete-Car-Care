import mongoose from 'mongoose';

const referralRewardLedgerSchema = new mongoose.Schema(
  {
    rewardCode: { type: String, required: true, unique: true },
    leadId: { type: mongoose.Schema.Types.ObjectId, ref: 'InsuranceLead', required: true },
    technicianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', default: null },
    policyType: { type: String, default: 'comprehensive' },
    rewardAmount: { type: Number, required: true },
    payoutStatus: {
      type: String,
      enum: ['pending_policy_issuance', 'approved_pending_payout', 'paid', 'cancelled'],
      default: 'approved_pending_payout',
    },
    payoutRef: { type: String, default: '' },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

export const ReferralRewardLedger = mongoose.model('ReferralRewardLedger', referralRewardLedgerSchema);
