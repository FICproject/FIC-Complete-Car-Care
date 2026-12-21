import mongoose from 'mongoose';

const serviceCatalogSchema = new mongoose.Schema(
  {
    categoryName: { type: String, required: true, trim: true },
    serviceName: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    pricingModel: {
      type: String,
      enum: ['fixed', 'vehicle_type', 'package', 'location', 'quotation'],
      default: 'package',
    },
    basePrice: { type: Number, required: true },
    commissionRate: { type: Number, min: 0, max: 100, default: null },
    doorstepCharge: { type: Number, default: 199 },
    estimatedDurationMins: { type: Number, default: 90 },
    allowedModes: [{ type: String, enum: ['shop_visit', 'doorstep'] }],
    requiredSkills: [{ type: String }],
    highlights: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const ServiceCatalog = mongoose.model('ServiceCatalog', serviceCatalogSchema);
