import mongoose from 'mongoose';

const masterPaymentLedgerSchema = new mongoose.Schema(
  {
    txnCode: { type: String, required: true, unique: true },
    direction: { type: String, enum: ['credit', 'debit'], required: true },
    category: {
      type: String,
      enum: ['service_booking', 'extra_estimate', 'franchise_dispatch', 'tech_referral_payout', 'procurement_order', 'insurance_commission'],
      required: true,
    },
    referenceType: { type: String, default: 'ServiceBookings' },
    referenceId: { type: mongoose.Schema.Types.ObjectId },
    referenceCode: { type: String, default: '' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    userRole: { type: String, default: '' },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', default: null },
    grossAmount: { type: Number, required: true },
    royaltyAmount: { type: Number, default: 0 },
    netAmount: { type: Number, required: true },
    gatewayOrBankRef: { type: String, default: '' },
    settlementStatus: {
      type: String,
      enum: ['collected_in_fic', 'holding_window', 'ready_for_dispatch', 'dispatched', 'on_hold'],
      default: 'collected_in_fic',
    },
    deliveredAt: { type: Date, default: null },
    eligibleDispatchAt: { type: Date, default: null },
    dispatchedAt: { type: Date, default: null },
    dispatchedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const MasterPaymentLedger = mongoose.model('MasterPaymentLedger', masterPaymentLedgerSchema);
