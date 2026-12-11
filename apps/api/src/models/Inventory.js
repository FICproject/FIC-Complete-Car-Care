import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema(
  {
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', required: true, index: true },
    productName: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    description: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'pcs' },
    purchasePrice: { type: Number, required: true, min: 0 },
    supplier: { type: String, default: 'FIC Central Supply' },
    minStock: { type: Number, default: 5 },
    movements: [
      {
        type: { type: String, enum: ['add', 'usage', 'damaged', 'procurement'], required: true },
        qty: { type: Number, required: true },
        note: String,
        actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('Inventory', inventorySchema);
