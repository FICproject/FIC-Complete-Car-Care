import mongoose from 'mongoose';

const vehicleMasterCatalogSchema = new mongoose.Schema(
  {
    brand: { type: String, required: true, trim: true },
    carType: {
      type: String,
      enum: ['Hatchback', 'Sedan', 'Compact SUV', 'SUV', 'MUV', 'EV'],
      required: true,
    },
    model: { type: String, required: true, trim: true },
    variants: [{ type: String }],
    fuelTypes: [{ type: String }],
    source: { type: String, enum: ['nhtsa_vpic', 'indian_master_seed'], default: 'indian_master_seed' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const VehicleMasterCatalog = mongoose.model('VehicleMasterCatalog', vehicleMasterCatalogSchema);
