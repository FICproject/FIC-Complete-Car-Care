import mongoose from 'mongoose';

const insurancePolicyApplicationSchema = new mongoose.Schema(
  {
    applicationCode: { type: String, required: true, unique: true },
    policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'CarModelInsurancePolicy', required: true },
    policySnapshot: {
      brand: String,
      carType: String,
      model: String,
      fuelType: String,
      coverageType: String,
      planName: String,
      quotedAmount: Number,
    },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    customerEmail: { type: String, default: '' },
    vehicleRegNo: { type: String, required: true, uppercase: true },
    manufacturingYear: { type: String, default: '' },
    rtoCity: { type: String, default: '' },
    policyStatus: { type: String, enum: ['Renewal Due', 'Expired', 'Brand New Car'], default: 'Renewal Due' },
    claimMade: { type: Boolean, default: false },
    referralCode: { type: String, default: '' },
    status: {
      type: String,
      enum: ['new', 'in_progress', 'quote_shared', 'policy_issued', 'rejected'],
      default: 'new',
    },
    issuedPolicyPdfUrl: { type: String, default: '' },
    supervisorNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const InsurancePolicyApplication = mongoose.model('InsurancePolicyApplication', insurancePolicyApplicationSchema);
