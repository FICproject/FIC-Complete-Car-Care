import mongoose from 'mongoose';

const estimateSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceBooking', required: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    version: { type: Number, default: 1 },
    lineItems: [
      {
        description: { type: String, required: true },
        amount: { type: Number, required: true },
        approved: { type: Boolean, default: true },
      },
    ],
    totalAmount: { type: Number, required: true },
    customerDecision: {
      type: String,
      enum: ['pending', 'approved', 'partially_approved', 'rejected'],
      default: 'pending',
    },
    decidedAt: { type: Date },
  },
  { timestamps: true }
);

export const Estimate = mongoose.model('Estimate', estimateSchema);
