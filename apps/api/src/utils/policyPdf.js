import path from 'path';

export const ALLOWED_POLICY_DOC_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
]);

export const MAX_POLICY_DOC_BYTES = 5 * 1024 * 1024; // 5 MB

export function sanitizePolicyFilename(rawName, fallback = 'Car_Insurance_Policy.pdf') {
  const base = path.basename(String(rawName || '').trim());
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '').slice(0, 120);
  return cleaned || fallback;
}

export function validateUploadedPolicyDoc(doc) {
  if (!doc || typeof doc !== 'object') {
    return { valid: false, message: 'Policy document payload is required.' };
  }

  const mimeType = String(doc.mimeType || '').trim().toLowerCase();
  if (!ALLOWED_POLICY_DOC_MIMES.has(mimeType)) {
    return { valid: false, message: 'Only PDF, PNG, or JPG policy documents are allowed.' };
  }

  let rawBase64 = String(doc.base64Data || doc.data || '').trim();
  const dataUrlPrefix = /^data:[a-z0-9/+.-]+;base64,/i;
  if (dataUrlPrefix.test(rawBase64)) {
    rawBase64 = rawBase64.replace(dataUrlPrefix, '');
  }
  rawBase64 = rawBase64.replace(/\s+/g, '');

  if (!rawBase64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(rawBase64)) {
    return { valid: false, message: 'Invalid encoded document content.' };
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length === 0) {
    return { valid: false, message: 'Uploaded document cannot be empty.' };
  }
  if (buffer.length > MAX_POLICY_DOC_BYTES) {
    return { valid: false, message: 'Policy document must be 5 MB or smaller.' };
  }

  const ext = mimeType === 'application/pdf' ? '.pdf' : mimeType === 'image/png' ? '.png' : '.jpg';
  let fileName = sanitizePolicyFilename(doc.fileName, `Car_Insurance_Policy${ext}`);
  if (!fileName.toLowerCase().endsWith(ext) && !(ext === '.jpg' && fileName.toLowerCase().endsWith('.jpeg'))) {
    fileName = `${fileName.replace(/\.[^.]+$/, '')}${ext}`;
  }

  return {
    valid: true,
    fileName,
    mimeType,
    base64Data: rawBase64,
    sizeBytes: buffer.length,
  };
}

export function serializeLeadForClient(leadDoc) {
  const obj = typeof leadDoc?.toObject === 'function' ? leadDoc.toObject() : { ...leadDoc };
  const docs = obj.docs && typeof obj.docs === 'object' ? { ...obj.docs } : {};
  const hasUploadedBinary = Boolean(docs.issuedPolicyData);
  const policyDocumentName =
    docs.issuedPolicyFileName ||
    obj.policyDocumentName ||
    (obj.status === 'policy_issued'
      ? sanitizePolicyFilename(`${obj.vehicleRegNo || 'CAR'}_Insurance_Policy.pdf`)
      : '');
  const policyDocumentMimeType =
    docs.issuedPolicyMimeType ||
    obj.policyDocumentMimeType ||
    (obj.status === 'policy_issued' ? 'application/pdf' : '');
  const policyDocumentUploadedAt =
    docs.issuedPolicyUploadedAt || obj.policyDocumentUploadedAt || obj.policyDetails?.issuedAt || null;

  // Never send multi-megabyte base64 data inside lead list payloads
  delete docs.issuedPolicyData;
  delete obj.issuedPolicyData;

  return {
    ...obj,
    docs,
    paymentStatus: obj.paymentStatus || (obj.status === 'policy_issued' ? 'paid' : 'unpaid'),
    paidAmount: Number(obj.paidAmount || obj.policyDetails?.finalPremiumPaid || 0),
    paymentMethod: obj.paymentMethod || '',
    paymentTransactionId: obj.paymentTransactionId || '',
    paidAt: obj.paidAt || null,
    hasPolicyDocument: hasUploadedBinary || obj.status === 'policy_issued',
    hasUploadedDocument: hasUploadedBinary,
    policyDocumentName,
    policyDocumentMimeType,
    policyDocumentUploadedAt,
  };
}

function escapePdfText(value) {
  return String(value ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates a valid, standards-compliant single-page PDF certificate buffer
 * when an issued policy is downloaded before an external PDF was uploaded.
 */
export function buildFallbackPolicyPdfBuffer(lead) {
  const regNo = escapePdfText(lead.vehicleRegNo || 'N/A');
  const customerName = escapePdfText(lead.customerName || 'Valued Customer');
  const phone = escapePdfText(lead.customerPhone || 'N/A');
  const policyNo = escapePdfText(lead.policyNumber || lead.policyDetails?.policyNumber || `FIC-POL-${String(lead.leadCode || '001')}`);
  const insurer = escapePdfText(lead.insurerName || lead.policyDetails?.insurerPartner || 'FIC Motor Insurance Desk');
  const plan = escapePdfText(lead.planType || 'Comprehensive');
  const carName = escapePdfText(
    [lead.carMake, lead.carModel, lead.carVariant].filter(Boolean).join(' ') ||
      lead.vehicleDetails?.makeModelVariant ||
      lead.vehicleModel ||
      'Motor Vehicle'
  );
  const idv = Number(lead.idvAmount || 0);
  const premium = Number(lead.paidAmount || lead.quotedPremium || lead.policyDetails?.quotedPremium || 0);
  const validUntil = escapePdfText(lead.nextExpiryDate || '1 Year from Issue Date');
  const txnId = escapePdfText(lead.paymentTransactionId || 'Verified at Desk');
  const addonsList = Array.isArray(lead.addons) && lead.addons.length > 0 ? escapePdfText(lead.addons.join(', ')) : 'Standard Cover';
  const issuedDate = escapePdfText(new Date(lead.updatedAt || Date.now()).toISOString().split('T')[0]);

  const lines = [
    { size: 18, bold: true, y: 760, text: 'FIC COMPLETE CAR CARE - MOTOR INSURANCE CERTIFICATE' },
    { size: 11, bold: false, y: 736, text: 'Official Policy Summary & Verification Document' },
    { size: 11, bold: true, y: 700, text: `Policy Number: ${policyNo}` },
    { size: 11, bold: false, y: 680, text: `Issue Date: ${issuedDate}` },
    { size: 11, bold: false, y: 660, text: `Valid Until: ${validUntil}` },
    { size: 13, bold: true, y: 622, text: 'POLICYHOLDER & VEHICLE DETAILS' },
    { size: 11, bold: false, y: 600, text: `Customer Name: ${customerName}` },
    { size: 11, bold: false, y: 580, text: `Registered Mobile: ${phone}` },
    { size: 11, bold: false, y: 560, text: `Vehicle Registration: ${regNo}` },
    { size: 11, bold: false, y: 540, text: `Vehicle Model: ${carName}` },
    { size: 13, bold: true, y: 500, text: 'COVERAGE & PAYMENT DETAILS' },
    { size: 11, bold: false, y: 478, text: `Insurer / Desk: ${insurer}` },
    { size: 11, bold: false, y: 458, text: `Selected Plan: ${plan}` },
    { size: 11, bold: false, y: 438, text: `Additional Covers: ${addonsList}` },
    { size: 11, bold: false, y: 418, text: `Insured Declared Value (IDV): INR ${idv.toLocaleString('en-IN')}` },
    { size: 11, bold: true, y: 398, text: `Total Premium Paid: INR ${premium.toLocaleString('en-IN')}` },
    { size: 11, bold: false, y: 378, text: `Payment Reference: ${txnId}` },
    { size: 10, bold: false, y: 320, text: 'This certificate confirms that your car insurance policy has been processed and' },
    { size: 10, bold: false, y: 304, text: 'verified by the FIC CCCP Insurance Supervisor Desk. Keep a digital or printed' },
    { size: 10, bold: false, y: 288, text: 'copy for roadside checks, cashless garage repairs, and renewal reference.' },
  ];

  const streamOps = ['0.08 0.16 0.32 rg', '50 724 512 2 re f', '0 0 0 rg'];
  for (const line of lines) {
    streamOps.push('BT');
    streamOps.push(`${line.bold ? '/F2' : '/F1'} ${line.size} Tf`);
    streamOps.push(`50 ${line.y} Td`);
    streamOps.push(`(${line.text}) Tj`);
    streamOps.push('ET');
  }
  const streamContent = streamOps.join('\n') + '\n';

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}endstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
