import mongoose from 'mongoose';

const insuranceLeadSchema = new mongoose.Schema(
  {
    leadCode: { type: String, required: true, unique: true },
    recordCategory: {
      type: String,
      enum: ['policy_enquiry', 'claim_assistance'],
      default: 'policy_enquiry',
    },
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    referrerRole: { type: String, default: '' },
    lockedRewardAmount: { type: Number, default: 0 },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    vehicleRegNo: { type: String, required: true, uppercase: true },
    inquiryType: {
      type: String,
      enum: ['Renewal', 'Expired', 'New Car', 'Claim Assistance'],
      default: 'Renewal',
    },
    vehicleDetails: {
      vehicleClass: { type: String, default: '' },
      makeModelVariant: { type: String, default: '' },
      regYear: { type: String, default: '' },
      rto: { type: String, default: '' },
      chassisNo: { type: String, default: '' },
      engineNo: { type: String, default: '' },
      ccOrKw: { type: String, default: '' },
    },
    policyDetails: {
      policyType: {
        type: String,
        enum: ['comprehensive', 'standalone_od', 'third_party'],
        default: 'comprehensive',
      },
      prevInsurer: { type: String, default: '' },
      prevExpiryDate: { type: String, default: '' },
      claimMade: { type: Boolean, default: false },
      ncbPercent: { type: Number, default: 20 },
      addOns: [{ type: String }],
      nomineeName: { type: String, default: '' },
      quotedPremium: { type: Number, default: 0 },
      finalPremiumPaid: { type: Number, default: 0 },
      ficEarningsAmount: { type: Number, default: 0 },
      partnerSource: { type: String, default: 'ACKO' },
      insurerPartner: { type: String, default: '' },
      policyNumber: { type: String, default: '' },
      issuedAt: { type: Date },
    },
    claimDetails: {
      claimType: { type: String, enum: ['Cashless', 'Reimbursement', ''], default: '' },
      incidentDate: { type: String, default: '' },
      description: { type: String, default: '' },
    },
    docs: {
      rcUrl: { type: String, default: '' },
      prevPolicyUrl: { type: String, default: '' },
      pucUrl: { type: String, default: '' },
      inspectionPhotos: [{ type: String }],
      issuedPolicyPdfUrl: { type: String, default: '' },
    },
    assignedSupId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    selectedCatalogPlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'InsuranceCatalogPlan', default: null },
    selectedPlanSnapshot: {
      insurerName: String,
      planTitle: String,
      planCategory: String,
      brand: String,
      carType: String,
      model: String,
      fuelType: String,
      indicativeAmount: Number,
    },
    status: {
      type: String,
      enum: ['new', 'contacted', 'details_collected', 'quote_sent', 'policy_issued', 'rejected'],
      default: 'new',
    },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const InsuranceLead = mongoose.model('InsuranceLead', insuranceLeadSchema);
