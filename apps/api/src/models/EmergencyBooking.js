import mongoose from 'mongoose';

const emergencyBookingSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    vehicleModel: { type: String, required: true, trim: true },
    vehicleRegNo: { type: String, default: '', trim: true },
    issueType: {
      type: String,
      enum: ['Flat Tire', 'Dead Battery', 'Engine Breakdown', 'Towing Needed', 'Fuel Empty', 'Key Lockout', 'Accident Recovery', 'Other'],
      default: 'Engine Breakdown',
    },
    locationText: { type: String, required: true, trim: true },
    pincode: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', default: null, index: true },
    assignedTechId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedTechName: { type: String, default: '' },
    etaMinutes: { type: Number, default: 25 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'dispatched', 'in_progress', 'resolved', 'cancelled'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

export const EmergencyBooking = mongoose.model('EmergencyBooking', emergencyBookingSchema);
