import mongoose from 'mongoose';

const storeProductSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    brand: { type: String, default: 'FIC Pro', trim: true },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    description: { type: String, default: '' },
    unit: { type: String, default: 'Unit / Machine' },
    b2bPrice: { type: Number, required: true },
    mrp: { type: Number, required: true },
    gstPercent: { type: Number, default: 18 },
    stockQty: { type: Number, default: 20, min: 0 },
    lowStockThreshold: { type: Number, default: 5 },
    minOrderQty: { type: Number, default: 1 },
    warrantyMonths: { type: Number, default: 12 },
    imageUrl: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const StoreProduct = mongoose.model('StoreProduct', storeProductSchema);
