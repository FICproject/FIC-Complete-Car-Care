import mongoose from 'mongoose';

const franchiseSchema = new mongoose.Schema(
  {
    franchiseCode: { type: String, unique: true, sparse: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    garageName: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    state: { type: String, required: true },
    district: { type: String, required: true },
    city: { type: String, required: true },
    pincode: { type: String, required: true },
    approvedPincodes: [{ type: String }],
    authorizedServices: [{ type: String }],
    supportedModes: [{ type: String, enum: ['shop_visit', 'doorstep'] }],
    bayCount: { type: Number, default: 2 },
    premisesType: { type: String, enum: ['owned', 'rented'], default: 'rented' },
    techCount: { type: Number, default: 2 },
    panNumber: { type: String, default: '' },
    aadhaarNumber: { type: String, default: '' },
    gstin: { type: String, default: '' },
    tradeLicenseNo: { type: String, default: '' },
    mouSigned: { type: Boolean, default: false },
    royaltyRule: {
      type: { type: String, enum: ['percentage', 'fixed'], default: 'percentage' },
      value: { type: Number, default: 15 },
      effectiveFrom: { type: Date, default: Date.now },
    },
    bankDetails: {
      accountHolder: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifsc: { type: String, default: '' },
      upiId: { type: String, default: '' },
    },
    kycDocs: {
      gstDocUrl: { type: String, default: '' },
      bankProofUrl: { type: String, default: '' },
      mouPdfUrl: { type: String, default: '' },
      garagePhotos: [{ type: String }],
    },
    kycStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected', 'suspended'],
      default: 'pending',
    },
    rejectionReason: { type: String, default: '' },
    rating: { type: Number, default: 4.7 },
  },
  { timestamps: true }
);

export const Franchise = mongoose.model('Franchise', franchiseSchema);
