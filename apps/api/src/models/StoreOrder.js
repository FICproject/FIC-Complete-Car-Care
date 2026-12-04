import mongoose from 'mongoose';

const storeOrderSchema = new mongoose.Schema(
  {
    orderCode: { type: String, required: true, unique: true },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', required: true },
    orderedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'StoreProduct' },
        name: String,
        sku: String,
        qty: Number,
        unitPrice: Number,
      },
    ],
    totalAmount: { type: Number, required: true },
    paymentRef: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending_verification', 'processing', 'dispatched', 'delivered', 'cancelled'],
      default: 'pending_verification',
    },
  },
  { timestamps: true }
);

export const StoreOrder = mongoose.model('StoreOrder', storeOrderSchema);
