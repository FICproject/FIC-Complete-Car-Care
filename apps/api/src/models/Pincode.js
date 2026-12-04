import mongoose from 'mongoose';

const pincodeSchema = new mongoose.Schema(
  {
    state: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, unique: true, trim: true },
    isActive: { type: Boolean, default: true },
    mappedFranchises: [
      {
        franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise' },
        authorizedCategories: [{ type: String }],
        allowedModes: [{ type: String, enum: ['shop_visit', 'doorstep'] }],
      },
    ],
  },
  { timestamps: true }
);

export const Pincode = mongoose.model('Pincode', pincodeSchema);
