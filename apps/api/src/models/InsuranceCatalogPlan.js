import mongoose from 'mongoose';

const insuranceCatalogPlanSchema = new mongoose.Schema(
  {
    planCode: { type: String, required: true, unique: true },
    insurerName: { type: String, required: true, trim: true },
    insurerLogoUrl: { type: String, default: '' },
    planBannerUrl: { type: String, default: '' },
    planTitle: { type: String, required: true, trim: true },
    planCategory: {
      type: String,
      enum: ['comprehensive', 'zero_dep', 'standalone_od', 'third_party', 'ev_shield', 'pay_as_you_drive'],
      default: 'comprehensive',
    },
    brand: { type: String, default: 'All Brands', trim: true },
    carType: { type: String, default: 'All Types', trim: true },
    model: { type: String, default: 'All Models', trim: true },
    fuelType: { type: String, default: 'All Fuels', trim: true },
    indicativeAmount: { type: Number, required: true },
    idvNote: { type: String, default: '' },
    includedAddOns: [{ type: String }],
    highlights: [{ type: String }],
    isActive: { type: Boolean, default: true },
    showOnLanding: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const InsuranceCatalogPlan = mongoose.model('InsuranceCatalogPlan', insuranceCatalogPlanSchema);
