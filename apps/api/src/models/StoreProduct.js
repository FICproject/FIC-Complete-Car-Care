import mongoose from 'mongoose';

const storeProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    sku: { type: String, required: true, unique: true },
    category: {
      type: String,
      enum: ['Chemicals', 'Equipment', 'PPF & Detailing', 'Tyres & Batteries', 'Uniforms & Toolkits'],
      required: true,
    },
    b2bPrice: { type: Number, required: true },
    mrp: { type: Number, required: true },
    stockQty: { type: Number, default: 50 },
    warrantyMonths: { type: Number, default: 12 },
    imageUrl: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const StoreProduct = mongoose.model('StoreProduct', storeProductSchema);
