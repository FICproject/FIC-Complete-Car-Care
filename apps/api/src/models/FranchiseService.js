import mongoose from 'mongoose';

const franchiseServiceSchema = new mongoose.Schema(
  {
    masterServiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceCatalog',
      default: null,
    },
    franchiseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Franchise',
      required: true,
      index: true,
    },
    serviceCenterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Franchise',
      required: true,
      index: true,
    },
    serviceName: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    vehicleType: {
      type: String,
      enum: ['Two Wheeler', 'Four Wheeler', 'Both'],
      default: 'Four Wheeler',
    },
    estimatedDuration: { type: String, default: '90 mins' },
    estimatedDurationMins: { type: Number, default: 90 },
    serviceImage: { type: String, default: '' },
    supportingDocuments: {
      type: [
        {
          url: { type: String, required: true },
          name: { type: String, required: true },
          mimeType: { type: String, default: '' },
          extension: { type: String, default: '' },
          size: { type: Number, default: 0 },
          uploadedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    availability: { type: Boolean, default: true },
    approvalStatus: {
      type: String,
      enum: ['Draft', 'Pending', 'Approved', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    isActive: { type: Boolean, default: false, index: true },
    rejectionReason: { type: String, default: '' },
    isNewServiceRequest: { type: Boolean, default: false },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

franchiseServiceSchema.index({ franchiseId: 1, serviceName: 1 }, { unique: true });

export const FranchiseService = mongoose.model('FranchiseService', franchiseServiceSchema);
