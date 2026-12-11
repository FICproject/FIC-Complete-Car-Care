import mongoose from 'mongoose';

const serviceBookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    vehicleSnapshot: {
      registrationNumber: String,
      make: String,
      model: String,
      fuelType: String,
      year: Number,
    },
    servicePincode: { type: String, required: true },
    serviceAddress: { type: String, default: '' },
    serviceMode: { type: String, enum: ['shop_visit', 'doorstep'], required: true },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', required: true },
    assignedTechId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    servicePackage: {
      serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceCatalog' },
      serviceName: String,
      categoryName: String,
    },
    price: { type: Number, required: true },
    scheduledDate: { type: String, required: true },
    timeSlot: { type: String, required: true },
    status: {
      type: String,
      enum: [
        'booked',
        'assigned',
        'in_progress',
        'qc_pending',
        'rework_required',
        'completed',
        'delivered',
        'cancelled',
      ],
      default: 'booked',
    },
    beforePhotoUrl: { type: String, default: '' },
    afterPhotoUrl: { type: String, default: '' },
    qcChecklist: {
      exteriorWash: { type: Boolean, default: false },
      interiorVac: { type: Boolean, default: false },
      glassMirrors: { type: Boolean, default: false },
      tyresWheels: { type: Boolean, default: false },
      zeroScratches: { type: Boolean, default: false },
    },
    serviceSupRemarks: { type: String, default: '' },
    reworkCount: { type: Number, default: 0 },
    slaDeadline: { type: Date, required: true },
    delayReasonCode: {
      type: String,
      enum: ['awaiting_estimate', 'parts_delay', 'bay_congestion', 'doorstep_transit', 'qc_rework', 'tech_unavailable', 'other', ''],
      default: '',
    },
    delayRemarks: { type: String, default: '' },
    revisedEta: { type: Date },
    customerQuery: {
      hasOpenQuery: { type: Boolean, default: false },
      queryText: { type: String, default: '' },
      raisedAt: { type: Date },
      supervisorReply: { type: String, default: '' },
      resolvedAt: { type: Date },
    },
    startedAt: { type: Date },
    completedAt: { type: Date },
    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

export const ServiceBooking = mongoose.model('ServiceBooking', serviceBookingSchema);
