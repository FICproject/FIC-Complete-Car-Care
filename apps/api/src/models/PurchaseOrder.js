import mongoose from 'mongoose';

const purchaseOrderSchema = new mongoose.Schema(
  {
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', required: true, index: true },
    orderNumber: { type: String, required: true, unique: true },
    items: [
      {
        productName: { type: String, required: true },
        category: String,
        qty: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true, min: 0 },
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    supplier: { type: String, default: 'FIC Central Procurement' },
    status: {
      type: String,
      enum: ['Draft', 'Submitted', 'Pending Approval', 'Approved', 'Rejected', 'Processing', 'Dispatched', 'In Transit', 'Delivered', 'Cancelled'],
      default: 'Submitted',
    },
    expectedDelivery: Date,
  },
  { timestamps: true }
);

export default mongoose.model('PurchaseOrder', purchaseOrderSchema);
