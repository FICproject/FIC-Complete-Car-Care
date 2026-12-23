// AUTO-GENERATED from packages/shared-core — do not edit directly.
// Run `npm run sync:shared` from the repository root after changing shared-core.

/**
 * Shared insurance lead normalization, payload building, and status helpers.
 * Keeps Customer Website and Customer Mobile App synced to identical backend fields.
 */
import { LEAD_STATUS_META } from './constants.js';

export function getInsuranceStatusInfo(statusOrExpiry) {
  if (statusOrExpiry && LEAD_STATUS_META[statusOrExpiry]) {
    const meta = LEAD_STATUS_META[statusOrExpiry];
    return {
      status: meta.label,
      label: meta.label,
      color: meta.color,
      bg: meta.bg,
      border: meta.border,
      tone: meta.tone,
      step: meta.step,
    };
  }
  if (!statusOrExpiry) {
    const meta = LEAD_STATUS_META.new;
    return {
      status: meta.label,
      label: meta.label,
      color: meta.color,
      bg: meta.bg,
      border: meta.border,
      tone: meta.tone,
      step: meta.step,
    };
  }
  const expiry = new Date(statusOrExpiry);
  if (Number.isNaN(expiry.getTime())) {
    return {
      status: 'Active',
      label: 'Active',
      color: '#10B981',
      bg: '#ECFDF5',
      border: '#A7F3D0',
      tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      step: 5,
    };
  }
  const diffDays = Math.ceil((expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return {
      status: 'Expired',
      label: 'Expired',
      color: '#DC2626',
      bg: '#FEF2F2',
      border: '#FECACA',
      tone: 'bg-red-50 text-red-700 border-red-200',
      step: 0,
    };
  }
  if (diffDays <= 30) {
    return {
      status: 'Expiring Soon',
      label: `Expiring Soon (${diffDays} days)`,
      color: '#EA580C',
      bg: '#FFF7ED',
      border: '#FED7AA',
      tone: 'bg-orange-50 text-orange-700 border-orange-200',
      step: 5,
    };
  }
  return {
    status: 'Active',
    label: `Active (${diffDays} days left)`,
    color: '#10B981',
    bg: '#ECFDF5',
    border: '#A7F3D0',
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    step: 5,
  };
}

export function normalizeInsuranceLead(lead) {
  if (!lead) return null;
  const id = String(lead._id || lead.id || '');
  const vehicleRegNo = lead.vehicleRegNo || lead.registrationNumber || lead.vehicleReg || '';
  const carMake = lead.carMake || lead.make || lead.brand || '';
  const carModel = lead.carModel || lead.model || '';
  const carVariant = lead.carVariant || '';
  const vehicleModel =
    [carMake, carModel, carVariant].filter(Boolean).join(' ').trim() ||
    lead.vehicleDetails?.makeModelVariant ||
    lead.vehicleModel ||
    'Car Insurance';
  const quotedPremium = Number(
    lead.quotedPremium ?? lead.policyDetails?.quotedPremium ?? lead.premium ?? lead.amount ?? 0
  );
  const idvAmount = Number(lead.idvAmount ?? 0);
  const policyNumber = lead.policyNumber || lead.policyDetails?.policyNumber || '';
  const validUntil = lead.nextExpiryDate || lead.expiryDate || lead.policyExpiryDate || '';
  const insurerName =
    lead.insurerName || lead.policyDetails?.insurerPartner || lead.provider || 'CCCP Insurance Desk';
  const hasPolicyDocument = Boolean(
    lead.hasPolicyDocument ||
      lead.hasUploadedDocument ||
      lead.status === 'policy_issued' ||
      lead.docs?.issuedPolicyPdfUrl ||
      lead.docs?.issuedPolicyFileName
  );
  const paymentStatus =
    lead.paymentStatus || (lead.status === 'policy_issued' ? 'paid' : 'unpaid');

  return {
    ...lead,
    id,
    _id: id,
    leadCode: lead.leadCode || id,
    vehicleId: String(lead.vehicleId?._id || lead.vehicleId || ''),
    vehicleRegNo,
    vehicleReg: vehicleRegNo,
    carMake,
    carModel,
    carVariant,
    vehicleModel,
    insurerName,
    provider: insurerName,
    policyNumber,
    policyType: lead.policyType || lead.inquiryType || 'Renewal',
    planType: lead.planType || lead.insuranceType || 'Comprehensive',
    insuranceType: lead.planType || lead.insuranceType || lead.policyType || 'Comprehensive',
    fuelType: lead.fuelType || 'Petrol',
    regYear: lead.regYear || lead.vehicleDetails?.regYear || '',
    rtoCode: lead.rtoCode || lead.vehicleDetails?.rto || '',
    previousExpiryDate: lead.previousExpiryDate || lead.policyDetails?.prevExpiryDate || '',
    nextExpiryDate: validUntil,
    startDate: lead.startDate || (lead.createdAt ? String(lead.createdAt).slice(0, 10) : ''),
    expiryDate: validUntil,
    quotedPremium,
    premium: String(quotedPremium),
    paidAmount: Number(lead.paidAmount || lead.policyDetails?.finalPremiumPaid || 0),
    idvAmount,
    addons: Array.isArray(lead.addons) ? lead.addons : [],
    claimMadeLastYear: Boolean(lead.claimMadeLastYear ?? lead.policyDetails?.claimMade),
    ncbPercent: Number(lead.ncbPercent ?? lead.policyDetails?.ncbPercent ?? 0),
    paymentStatus,
    paymentMethod: lead.paymentMethod || '',
    paymentTransactionId: lead.paymentTransactionId || '',
    paidAt: lead.paidAt || null,
    hasPolicyDocument,
    hasUploadedDocument: hasPolicyDocument,
    policyDocumentName:
      lead.policyDocumentName ||
      lead.docs?.issuedPolicyFileName ||
      `${String(vehicleRegNo || 'CAR').replace(/[^a-zA-Z0-9_-]/g, '_')}_Insurance_Policy.pdf`,
    policyDocumentMimeType:
      lead.policyDocumentMimeType || lead.docs?.issuedPolicyMimeType || 'application/pdf',
    policyDocumentUploadedAt:
      lead.policyDocumentUploadedAt || lead.docs?.issuedPolicyUploadedAt || null,
    status: lead.status || 'new',
    notes: lead.notes || lead.customerRemarks || '',
  };
}

export function getLeadDisplayFields(lead) {
  const meta = LEAD_STATUS_META[lead?.status] || LEAD_STATUS_META.new;
  const premium = Number(
    lead?.quotedPremium || lead?.policyDetails?.quotedPremium || lead?.premium || 0
  );
  const idv = Number(lead?.idvAmount || 0);
  const policyNo = lead?.policyNumber || lead?.policyDetails?.policyNumber || '';
  const validUntil = lead?.nextExpiryDate || lead?.expiryDate || '';
  const isPaid =
    lead?.paymentStatus === 'paid' ||
    lead?.status === 'payment_completed' ||
    lead?.status === 'policy_issued';
  const canPayNow =
    premium > 0 &&
    !isPaid &&
    lead?.status !== 'policy_issued' &&
    lead?.status !== 'rejected';
  const canDownloadPolicy = Boolean(
    lead?.status === 'policy_issued' || lead?.hasPolicyDocument || lead?.hasUploadedDocument
  );
  const carTitle =
    [lead?.carMake, lead?.carModel, lead?.carVariant].filter(Boolean).join(' ').trim() ||
    lead?.vehicleDetails?.makeModelVariant ||
    lead?.vehicleModel ||
    'Car Insurance';
  const regNo = lead?.vehicleRegNo || lead?.vehicleReg || '';
  const fileName =
    lead?.policyDocumentName ||
    `${String(regNo || 'CAR').replace(/[^a-zA-Z0-9_-]/g, '_')}_Insurance_Policy.pdf`;

  return {
    meta,
    premium,
    idv,
    policyNo,
    validUntil,
    isPaid,
    canPayNow,
    canDownloadPolicy,
    carTitle,
    regNo,
    fileName,
    addons: Array.isArray(lead?.addons) ? lead.addons : [],
  };
}

export function buildInsuranceLeadPayload(form = {}) {
  const claimMade = Boolean(form.claimMadeLastYear ?? form.claimMade);
  return {
    vehicleId: form.vehicleId || undefined,
    customerName: String(form.customerName || '').trim(),
    customerPhone: String(form.customerPhone || '').trim(),
    vehicleRegNo: String(form.vehicleRegNo || '').trim().toUpperCase(),
    carMake: String(form.carMake || '').trim(),
    carModel: String(form.carModel || '').trim(),
    carVariant: String(form.carVariant || '').trim(),
    fuelType: form.fuelType || 'Petrol',
    regYear: Number(form.regYear) || new Date().getFullYear(),
    rtoCode: String(form.rtoCode || '').trim().toUpperCase(),
    policyType: form.policyType || 'Renewal',
    previousExpiryDate: String(form.previousExpiryDate || '').trim(),
    planType: form.planType || 'Zero-Dep',
    claimMadeLastYear: claimMade,
    ncbPercent: claimMade ? 0 : Number(form.ncbPercent ?? 25),
    notes: String(form.notes || '').trim(),
    ...(form.source ? { source: form.source } : {}),
  };
}
