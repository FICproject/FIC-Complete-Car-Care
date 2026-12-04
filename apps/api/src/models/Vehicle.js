import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    registrationNumber: { type: String, required: true, uppercase: true, trim: true },
    make: { type: String, required: true },
    model: { type: String, required: true },
    variant: { type: String, default: '' },
    fuelType: { type: String, enum: ['Petrol', 'Diesel', 'EV', 'CNG', 'Hybrid'], default: 'Petrol' },
    year: { type: Number, required: true },
    vehicleClass: { type: String, enum: ['Hatchback', 'Sedan', 'SUV', 'EV', 'Luxury'], default: 'SUV' },
    rcDocUrl: { type: String, default: '' },
    insuranceExpiry: { type: Date },
  },
  { timestamps: true }
);

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
