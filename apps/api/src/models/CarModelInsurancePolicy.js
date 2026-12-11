import mongoose from 'mongoose';

const carModelInsurancePolicySchema = new mongoose.Schema(
  {
    make: { type: String, required: true, trim: true },
    brand: { type: String, trim: true },
    carType: { type: String, default: 'SUV', trim: true },
    model: { type: String, required: true, trim: true },
    variant: { type: String, default: 'All Variants', trim: true },
    fuelType: { type: String, enum: ['Petrol', 'Diesel', 'CNG', 'EV', 'Hybrid'], default: 'Petrol' },
    vehicleClass: { type: String, enum: ['Hatchback', 'Sedan', 'Compact SUV', 'SUV', 'MUV', 'EV'], default: 'SUV' },
    planName: { type: String, default: 'Comprehensive Shield Plan', trim: true },
    coverageType: { type: String, enum: ['comprehensive', 'standalone_od', 'third_party'], default: 'comprehensive' },
    partnerSource: { type: String, default: 'ACKO', trim: true },
    quotedAmount: { type: Number, default: 0 },
    indicativePremiumMin: { type: Number, default: 0 },
    indicativePremiumMax: { type: Number, default: 0 },
    indicativeIdv: { type: Number, default: 0 },
    indicativeIdvNote: { type: String, default: '' },
    expectedCommission: { type: Number, default: 800 },
    addOns: [{ type: String }],
    highlights: { type: String, default: '' },
    termsNotes: { type: String, default: '' },
    isPublished: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const CarModelInsurancePolicy = mongoose.model('CarModelInsurancePolicy', carModelInsurancePolicySchema);
