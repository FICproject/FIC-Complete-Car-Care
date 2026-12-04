import mongoose from 'mongoose';

const paymentAndRoyaltySchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceBooking', required: true },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', required: true },
    idempotencyKey: { type: String, required: true, unique: true },
    amount: { type: Number, required: true },
    providerRef: { type: String, default: '' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'paid' },
    royaltyBreakdown: {
      grossAmount: { type: Number, default: 0 },
      discounts: { type: Number, default: 0 },
      taxes: { type: Number, default: 0 },
      gatewayFees: { type: Number, default: 0 },
      refunds: { type: Number, default: 0 },
      netCollections: { type: Number, default: 0 },
      companyRoyalty: { type: Number, default: 0 },
      franchisePayable: { type: Number, default: 0 },
    },
    settlementStatus: {
      type: String,
      enum: ['pending_completion', 'ready_for_payout', 'on_hold', 'settled'],
      default: 'pending_completion',
    },
    payoutRef: { type: String, default: '' },
    settledAt: { type: Date },
  },
  { timestamps: true }
);

export const PaymentAndRoyalty = mongoose.model('PaymentAndRoyalty', paymentAndRoyaltySchema);
