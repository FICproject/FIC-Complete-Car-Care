import express from 'express';
import mongoose from 'mongoose';
import { ok, fail, verifyJWT, authorizeRoles, registerOfflineStatusResolver } from './middleware/auth.js';
import { sendFranchiseDecisionEmail } from './utils/emailService.js';
import {
  buildFallbackPolicyPdfBuffer,
  sanitizePolicyFilename,
  serializeLeadForClient,
  validateUploadedPolicyDoc,
} from './utils/policyPdf.js';
import { emitRealtimeEvent } from './services/realtime.js';
import { sanitizeCompletionLocation, sanitizeCompletionPhotos, sanitizeCompletionPhoto } from './utils/completionUpload.js';
import { isPushConfigured, verifyFcmConnection } from './utils/pushService.js';

const router = express.Router();

const OFFLINE_DEFAULT_SLOTS = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '01:00 PM - 03:00 PM',
  '03:00 PM - 05:00 PM',
  '05:00 PM - 07:00 PM',
];

const getOfflineUserId = (user) => String(user?._id || user?.id || user?.role || '');

function addDurationOffline(date, duration, unit = 'months') {
  const d = new Date(date);
  if (unit === 'days') d.setDate(d.getDate() + duration);
  else if (unit === 'years') d.setFullYear(d.getFullYear() + duration);
  else d.setMonth(d.getMonth() + duration);
  return d;
}

function pushOfflineNotification({ userId, targetRole = 'customer', title, body, category = 'service', priority = 'normal', actionPath = '', senderName = 'FIC Operations', senderRole = 'system' }) {
  if (!userId && !targetRole) return null;
  const notif = {
    _id: `notif-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    userId: userId ? String(userId) : undefined,
    targetRole,
    senderName,
    senderRole,
    category,
    priority,
    title,
    body,
    actionPath,
    readBy: [],
    dismissedBy: [],
    createdAt: new Date().toISOString(),
  };
  if (!Array.isArray(state.notifications)) state.notifications = [];
  state.notifications.unshift(notif);
  emitRealtimeEvent({
    event: 'notification:created',
    data: notif,
    userIds: userId ? [userId] : [],
    roles: !userId && targetRole ? [targetRole] : [],
  });
  return notif;
}

function pushOfflineCustomerNotification({ userId, title, body, category = 'service', priority = 'normal', actionPath = '' }) {
  if (!userId) return null;
  return pushOfflineNotification({ userId, targetRole: 'customer', title, body, category, priority, actionPath });
}

// In-memory demo store used ONLY when MongoDB is offline (readyState !== 1)
const state = {
  settlementHoldDays: 3,
  membershipPlans: [
    {
      _id: 'mplan-basic',
      name: 'Basic',
      description: 'Essential exterior car wash care for daily drivers.',
      price: 499,
      duration: 1,
      durationUnit: 'months',
      benefits: ['3 Exterior Car Washes'],
      serviceCredits: { exteriorWash: 3, interiorCleaning: 0 },
      eligibleServices: ['Exterior Car Wash', 'Foam Wash'],
      priorityBooking: false,
      termsAndConditions: 'Valid for 1 month on the registered vehicle across all participating CCCP hubs.',
      isActive: true,
    },
    {
      _id: 'mplan-premium',
      name: 'Premium',
      description: 'Balanced exterior and interior detailing with priority slots.',
      price: 999,
      duration: 3,
      durationUnit: 'months',
      benefits: ['6 Exterior Car Washes', '2 Interior Cleaning Sessions', 'Priority Booking'],
      serviceCredits: { exteriorWash: 6, interiorCleaning: 2 },
      eligibleServices: ['Exterior Car Wash', 'Foam Wash', 'Interior Cleaning', 'Interior Vacuuming'],
      priorityBooking: true,
      termsAndConditions: 'Valid for 3 months on the registered vehicle. Includes priority booking.',
      isActive: true,
    },
    {
      _id: 'mplan-annual',
      name: 'Annual',
      description: 'Year-round complete wash and interior care.',
      price: 2999,
      duration: 12,
      durationUnit: 'months',
      benefits: ['24 Exterior Car Washes', '6 Interior Cleaning Sessions', 'Priority Booking'],
      serviceCredits: { exteriorWash: 24, interiorCleaning: 6 },
      eligibleServices: ['Exterior Car Wash', 'Foam Wash', 'Interior Cleaning', 'Interior Vacuuming'],
      priorityBooking: true,
      termsAndConditions: 'Valid for 12 months on the registered vehicle. Includes priority booking.',
      isActive: true,
    },
  ],
  memberships: [],
  paymentOrders: new Map(),
  techReferralConfig: {
    isEnabled: true,
    rewardMode: 'fixed',
    fixedAmount: 400,
    tieredAmounts: { comprehensive: 500, standaloneOd: 350, thirdParty: 200 },
    updatedAt: new Date().toISOString(),
  },
  notifications: [
    {
      _id: 'notif-01',
      targetRole: 'admin',
      senderName: 'Onboarding Queue',
      senderRole: 'system',
      category: 'approval',
      priority: 'high',
      title: 'New Garage Application Waiting',
      body: 'Apex MotoSpa Koramangala uploaded KYC documents and is waiting for Main Admin approval.',
      actionPath: '/admin/onboarding',
      readBy: [],
      dismissedBy: [],
      createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    },
    {
      _id: 'notif-02',
      targetRole: 'admin',
      senderName: 'Karthik Narayanan',
      senderRole: 'service_sup',
      category: 'alert',
      priority: 'urgent',
      title: 'Parts Delay at AutoCare Hub Indiranagar',
      body: 'Requested backup dispatch from central store so customer delivery stays on schedule.',
      actionPath: '/admin/dashboard',
      readBy: [],
      dismissedBy: [],
      createdAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    },
    {
      _id: 'notif-03',
      targetRole: 'service_sup',
      senderName: 'Roadside Dispatch',
      senderRole: 'system',
      category: 'alert',
      priority: 'urgent',
      title: 'Roadside Breakdown Call Assigned',
      body: 'Customer reported a battery jump-start request near Indiranagar 100ft Road.',
      actionPath: '/service-sup/emergencies',
      readBy: [],
      dismissedBy: [],
      createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    },
    {
      _id: 'notif-05',
      targetRole: 'insurance_sup',
      senderName: 'Insurance Desk',
      senderRole: 'system',
      category: 'insurance',
      priority: 'high',
      title: '2 Garage Cars Have Expired Insurance',
      body: 'Divya Hegde and Nikhil Chatterjee are visiting partner garages with expired policies. Call them today.',
      actionPath: '/insurance-sup/service-leads',
      readBy: [],
      dismissedBy: [],
      createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    },
    {
      _id: 'notif-06',
      targetRole: 'insurance_sup',
      senderName: 'Rajeshwari Nair',
      senderRole: 'admin',
      category: 'notice',
      priority: 'normal',
      title: 'Submit Daily Policy Summary Before 6:30 PM',
      body: 'Please share today’s issued policy count and total earnings via Daily Reports.',
      actionPath: '/insurance-sup/reports',
      readBy: [],
      dismissedBy: [],
      createdAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
    },
    {
      _id: 'notif-07',
      targetRole: 'all_supervisors',
      senderName: 'Rajeshwari Nair',
      senderRole: 'admin',
      category: 'notice',
      priority: 'normal',
      title: 'Weekly Review Call Tomorrow at 10 AM',
      body: 'Both Service and Insurance supervisors please keep your daily summaries ready for review.',
      actionPath: '',
      readBy: [],
      dismissedBy: [],
      createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    },
  ],
  franchises: [
    {
      _id: 'fr-01',
      applicationRef: 'FRN-APP-10001',
      franchiseCode: 'FIC-FR-001',
      partnerProfile: 'Car Service Centre',
      garageName: 'AutoCare Hub Indiranagar',
      address: '128, 12th Main Road, HAL 2nd Stage, Indiranagar',
      city: 'Bengaluru',
      district: 'Bengaluru Urban',
      state: 'Karnataka',
      pincode: '560038',
      premisesType: 'owned',
      approvedPincodes: ['560038', '560008'],
      authorizedServices: ['Periodic Maintenance', 'Foam & Interior Detailing', 'AC & Cooling Care'],
      supportedModes: ['shop_visit', 'doorstep'],
      bayCount: 6,
      techCount: 5,
      panNumber: 'AABCF1234D',
      aadhaarNumber: '4821 9012 3456',
      gstin: '29AABCF1234D1Z5',
      tradeLicenseNo: 'BBMP/TL/2025/4821',
      mouSigned: true,
      kycStatus: 'verified',
      royaltyRule: { type: 'percentage', value: 12 },
      ownerId: { _id: 'demo-franchise', name: 'Vikram Shetty', phone: '9000000002', email: 'franchise@ficcccp.in' },
      bankDetails: { accountHolder: 'AutoCare Hub Pvt Ltd', accountNumber: '50200011224821', ifsc: 'HDFC0001234', upiId: 'autocarehub@okhdfcbank' },
      kycDocs: {
        gstDocUrl: 'uploaded://AutoCare_GST_Cert.pdf',
        bankProofUrl: 'uploaded://AutoCare_Cancelled_Cheque.jpg',
        mouPdfUrl: 'uploaded://Vikram_PAN_Aadhaar.pdf',
        garagePhotos: ['uploaded://Indiranagar_FrontBay.jpg', 'uploaded://Indiranagar_LiftBays.jpg'],
      },
      createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
    },
    {
      _id: 'fr-02',
      applicationRef: 'FRN-APP-20418',
      franchiseCode: null,
      partnerProfile: 'Detailing & Wash Studio',
      garageName: 'Apex MotoSpa Koramangala',
      address: '44, 80 Feet Road, 4th Block Koramangala',
      city: 'Bengaluru',
      district: 'Bengaluru Urban',
      state: 'Karnataka',
      pincode: '560034',
      premisesType: 'rented',
      approvedPincodes: [],
      authorizedServices: ['Foam & Interior Detailing', 'Ceramic & PPF Coating', 'Periodic Maintenance'],
      supportedModes: ['shop_visit', 'doorstep'],
      bayCount: 4,
      techCount: 3,
      panNumber: 'BGHPS8821K',
      aadhaarNumber: '6291 4408 7731',
      gstin: '29BGHPS8821K1Z2',
      tradeLicenseNo: 'BBMP/TL/2026/8821',
      mouSigned: true,
      kycStatus: 'pending',
      rejectionReason: '',
      royaltyRule: { type: 'percentage', value: 15 },
      ownerId: { _id: 'demo-pending', name: 'Suresh Gowda', phone: '9000000003', email: 'pending@ficcccp.in' },
      bankDetails: { accountHolder: 'Apex MotoSpa Enterprises', accountNumber: '004505009910', ifsc: 'ICIC0000451', upiId: 'apexmotospa@okicici' },
      kycDocs: {
        gstDocUrl: 'uploaded://ApexMotoSpa_GST.pdf',
        bankProofUrl: 'uploaded://ICICI_Cancelled_Cheque.png',
        mouPdfUrl: 'uploaded://Suresh_PAN_Copy.pdf',
        garagePhotos: ['uploaded://Koramangala_Storefront.jpg', 'uploaded://Detailing_Bay_1.jpg'],
      },
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ],
  pincodes: [
    {
      _id: 'pin-01',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      city: 'Bengaluru',
      pincode: '560038',
      isActive: true,
      mappedFranchises: [
        { franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar', franchiseCode: 'FIC-FR-001', kycStatus: 'verified' } },
      ],
    },
    {
      _id: 'pin-02',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      city: 'Bengaluru',
      pincode: '560034',
      isActive: true,
      mappedFranchises: [],
    },
  ],
  catalog: [
    {
      _id: 'srv-01',
      code: 'SRV-PM-101',
      name: 'General Periodic Service (40-Pt)',
      serviceName: 'General Periodic Service (40-Pt)',
      category: 'Periodic Maintenance',
      categoryName: 'Periodic Maintenance',
      description: '40-point vehicle health inspection, engine oil top-up/replacement, oil & air filter service, brake check, and exterior wash.',
      tier: 'Basic',
      basePrice: 3899,
      doorstepCharge: 299,
      estimatedMinutes: 120,
      estimatedDurationMins: 120,
      supportedModes: ['shop_visit', 'doorstep'],
      isActive: true,
    },
    {
      _id: 'srv-02',
      code: 'SRV-DT-201',
      name: 'Foam Wash & Deep Interior Detailing',
      serviceName: 'Foam Wash & Deep Interior Detailing',
      category: 'Foam & Interior Detailing',
      categoryName: 'Foam & Interior Detailing',
      description: 'pH-neutral snow foam wash, underbody rinse, interior vacuum, upholstery shampoo, and dashboard UV conditioning.',
      tier: 'Basic',
      basePrice: 1850,
      doorstepCharge: 199,
      estimatedMinutes: 90,
      estimatedDurationMins: 90,
      supportedModes: ['shop_visit', 'doorstep'],
      isActive: true,
    },
    {
      _id: 'srv-03',
      code: 'SRV-AC-301',
      name: 'AC Gas Refill & Cooling Coil Cleaning',
      serviceName: 'AC Gas Refill & Cooling Coil Cleaning',
      category: 'AC & Cooling Care',
      categoryName: 'AC & Cooling Care',
      description: 'AC vent temperature diagnostics, R134a refrigerant top-up, condenser flush, and cabin filter sanitization.',
      tier: 'Specialized',
      basePrice: 2499,
      doorstepCharge: 0,
      estimatedMinutes: 75,
      estimatedDurationMins: 75,
      supportedModes: ['shop_visit'],
      isActive: true,
    },
  ],
  bookings: [
    {
      _id: 'bk-01',
      bookingCode: 'BK-2026-1042',
      customerId: { _id: 'demo-customer', name: 'Arjun Mehta', phone: '9880112233' },
      customerName: 'Arjun Mehta',
      customerPhone: '9880112233',
      vehicleSnapshot: { registrationNumber: 'KA-01-MG-4410', make: 'Hyundai', model: 'Creta SX' },
      vehicleRegNo: 'KA-01-MG-4410',
      vehicleModel: 'Hyundai Creta SX',
      servicePackage: { serviceName: 'General Periodic Service (40-Pt)', category: 'Periodic Maintenance' },
      serviceName: 'General Periodic Service (40-Pt)',
      serviceMode: 'shop_visit',
      scheduledDate: new Date().toISOString().slice(0, 10),
      slaDeadline: new Date(Date.now() + 3600000 * 3).toISOString(),
      status: 'qc_pending',
      slaStatus: 'on_track',
      price: 3899,
      totalAmount: 3899,
      franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar', franchiseCode: 'FIC-FR-001' },
      assignedTechId: { _id: 'demo-tech', name: 'Rajesh Kumar', phone: '9000000006' },
      scheduledSlot: '10:00 AM - 12:00 PM',
      qcPhotos: { before: [], after: [] },
      updatedAt: new Date().toISOString(),
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
    {
      _id: 'bk-02',
      bookingCode: 'BK-2026-1043',
      customerId: { _id: 'cust-02', name: 'Priya Nair', phone: '9900245811' },
      customerName: 'Priya Nair',
      customerPhone: '9900245811',
      vehicleSnapshot: { registrationNumber: 'KA-05-JK-8821', make: 'Honda', model: 'City VX' },
      vehicleRegNo: 'KA-05-JK-8821',
      vehicleModel: 'Honda City VX',
      servicePackage: { serviceName: 'Foam Wash & Deep Interior Detailing', category: 'Foam & Interior Detailing' },
      serviceName: 'Foam Wash & Deep Interior Detailing',
      serviceMode: 'doorstep',
      scheduledDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
      slaDeadline: new Date(Date.now() - 3600000 * 12).toISOString(),
      status: 'completed',
      slaStatus: 'on_track',
      price: 1850,
      totalAmount: 1850,
      franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar', franchiseCode: 'FIC-FR-001' },
      assignedTechId: { _id: 'demo-tech', name: 'Rajesh Kumar', phone: '9000000006' },
      scheduledSlot: '02:00 PM - 04:00 PM',
      qcPhotos: { before: [], after: [] },
      customerQuery: { hasOpenQuery: false, resolvedAt: new Date(Date.now() - 3600000 * 5).toISOString(), supervisorReply: 'Delivered on time with QC sign-off.' },
      updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      _id: 'bk-03',
      bookingCode: 'BK-2026-1044',
      customerId: { _id: 'cust-03', name: 'Rohan Malhotra', phone: '9741088312' },
      customerName: 'Rohan Malhotra',
      customerPhone: '9741088312',
      vehicleSnapshot: { registrationNumber: 'KA-03-MN-7290', make: 'Tata', model: 'Nexon XZ+' },
      vehicleRegNo: 'KA-03-MN-7290',
      vehicleModel: 'Tata Nexon XZ+',
      servicePackage: { serviceName: 'AC Gas Refill & Cooling Coil Cleaning', category: 'AC & Cooling Care' },
      serviceName: 'AC Gas Refill & Cooling Coil Cleaning',
      serviceMode: 'shop_visit',
      scheduledDate: new Date().toISOString().slice(0, 10),
      slaDeadline: new Date(Date.now() - 3600000 * 2).toISOString(),
      status: 'in_progress',
      slaStatus: 'delayed',
      delayReasonCode: 'parts_delay',
      delayRemarks: 'Awaiting condenser O-ring kit from central store.',
      price: 2499,
      totalAmount: 2499,
      franchiseId: { _id: 'fr-02', garageName: 'Apex MotoSpa Koramangala', franchiseCode: 'FIC-FR-002' },
      assignedTechId: { _id: 'demo-tech', name: 'Rajesh Kumar', phone: '9000000006' },
      scheduledSlot: '11:00 AM - 01:00 PM',
      qcPhotos: { before: [], after: [] },
      customerQuery: { hasOpenQuery: true, queryText: 'When will AC service finish today?' },
      updatedAt: new Date().toISOString(),
      createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    },
  ],
  reports: [
    {
      _id: 'rep-01',
      reportCode: 'ESC-2026-014',
      category: 'delay_escalation',
      issueCategory: 'Parts / Consumables Delay',
      targetLabel: 'AutoCare Hub Indiranagar',
      severity: 'medium',
      title: 'Parts supplier delay on Brake Pad Kit',
      description: 'Requested backup dispatch from central procurement store for Indiranagar bay.',
      status: 'open',
      submittedBy: { _id: 'demo-servicesup', name: 'Karthik Narayanan', role: 'service_sup' },
      createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    },
  ],
  dailyReports: [
    {
      _id: 'dr-01',
      reportCode: 'DWR-2026-001',
      reportDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
      date: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
      shiftSlot: 'Full Day (09:00–19:00)',
      hubScope: 'All Assigned Hubs',
      slaHealth: 'attention_needed',
      priorityGarage: 'AutoCare Hub Indiranagar',
      bottleneckTags: ['Parts / Consumables Delay', 'Workshop Bay Congestion'],
      highlights: '93% first-pass QC approval across Bengaluru Urban hubs; zero doorstep no-shows.',
      adminActionRequired: 'Approve backup synthetic oil drum restock for Indiranagar bay before weekend rush.',
      urgentAdminReview: false,
      nextShiftHandover: 'Follow up on 2 pending morning AC gas refill jobs and verify Koramangala procurement receipt.',
      status: 'reviewed_by_admin',
      adminRemarks: 'Restock dispatch cleared from central store.',
      supervisorNotes: 'All Bengaluru hubs operating within SLA. One parts wait flagged for Indiranagar.',
      metrics: {
        totalBookings: 18,
        completedCount: 14,
        pendingCount: 3,
        delayedCount: 1,
        queriesRaised: 2,
        queriesResolved: 2,
        qcApproved: 13,
        qcRework: 1,
        procurementVerified: 2,
        techniciansOnDuty: 8,
        completedRevenue: 48650,
        pendingRevenue: 11200,
      },
      submittedBy: { _id: 'demo-servicesup', name: 'Karthik Narayanan' },
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  settlements: [
    {
      _id: 'set-01',
      bookingId: { _id: 'bk-02', bookingCode: 'BK-2026-1043' },
      franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar', franchiseCode: 'FIC-FR-001' },
      amount: 1850,
      paymentStatus: 'paid',
      settlementStatus: 'pending',
      royaltyBreakdown: { grossAmount: 1850, companyRoyalty: 222, franchiseShare: 1628 },
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  ledgerEntries: [
    {
      _id: 'ldg-01',
      txnCode: 'TXN-2026-0001',
      direction: 'credit',
      category: 'service_payment',
      referenceType: 'ServiceBooking',
      referenceCode: 'BK-2026-1043',
      userId: { _id: 'demo-customer', name: 'Arjun Mehta', phone: '9000000007', role: 'customer' },
      userRole: 'customer',
      franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar', franchiseCode: 'FIC-FR-001' },
      grossAmount: 3899,
      royaltyAmount: 468,
      netAmount: 3431,
      gatewayOrBankRef: 'RZP-99281741',
      settlementStatus: 'ready_for_dispatch',
      deliveredAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      eligibleDispatchAt: new Date(Date.now() - 86400000).toISOString(),
      notes: 'Customer online payment collected by FIC',
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
  ],
  storeProducts: [
    {
      _id: 'prod-01',
      sku: 'FIC-EQ-101',
      name: 'High-Pressure Foam Washer 160 Bar',
      brand: 'Karcher Pro',
      category: 'Pressure Washers & Vacuums',
      description: 'Commercial-grade 160 bar induction-motor pressure washer with brass pump head and snow-foam lance.',
      price: 18500,
      b2bPrice: 18500,
      mrp: 22900,
      stockQty: 12,
      lowStockThreshold: 5,
      warrantyMonths: 24,
      unit: 'unit',
      isActive: true,
    },
    {
      _id: 'prod-02',
      sku: 'FIC-CM-204',
      name: '5W-30 Fully Synthetic Engine Oil (20L)',
      brand: 'Castrol Edge Pro',
      category: 'Car Care Chemicals & PPF',
      description: 'API SP / ACEA C3 full-synthetic 20L workshop drum suitable for petrol and modern turbocharged engines.',
      price: 6400,
      b2bPrice: 6400,
      mrp: 8200,
      stockQty: 4,
      lowStockThreshold: 5,
      warrantyMonths: 12,
      unit: 'drum',
      isActive: true,
    },
  ],
  storeOrders: [
    {
      _id: 'ord-01',
      orderCode: 'ORD-2026-101',
      franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar', franchiseCode: 'FIC-FR-001' },
      items: [{ productId: 'prod-02', name: '5W-30 Fully Synthetic Engine Oil (20L)', qty: 2, price: 6400 }],
      totalAmount: 12800,
      paymentStatus: 'pending_verification',
      fulfillmentStatus: 'processing',
      status: 'pending',
      createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    },
  ],
  referralPayouts: [
    {
      _id: 'ref-01',
      leadId: { _id: 'ins-01', leadCode: 'INS-493', vehicleRegNo: 'KA-02-MG-5518', customerName: 'Ananya Rao' },
      technicianId: { _id: 'demo-tech', name: 'Rajesh Kumar', phone: '9000000006', payoutUpiId: 'rajesh.tech@okaxis' },
      franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar' },
      rewardAmount: 500,
      payoutStatus: 'approved_pending_payout',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  staff: [
    {
      _id: 'demo-servicesup',
      employeeCode: 'FIC-SUP-101',
      name: 'Karthik Narayanan',
      email: 'servicesup@ficcccp.in',
      phone: '9000000004',
      role: 'service_sup',
      designation: 'Zone Service Supervisor',
      dob: '1991-06-14',
      gender: 'Male',
      address: '14th Main, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      assignedZone: 'Bengaluru South',
      assignedPincodes: ['560038', '560034'],
      employmentType: 'Full-Time',
      workShift: 'General (9 AM - 6 PM)',
      joiningDate: '2024-03-15',
      experienceYears: 7,
      idProofType: 'PAN',
      idProofNumber: 'ABCPK4821D',
      reportingManager: 'Rajeshwari Iyer',
      emergencyContact: { name: 'Lakshmi Narayanan', relation: 'Spouse', phone: '9845011223' },
      isActive: true,
    },
    {
      _id: 'demo-insurancesup',
      employeeCode: 'FIC-INS-102',
      name: 'Meera Deshmukh',
      email: 'insurancesup@ficcccp.in',
      phone: '9000000005',
      role: 'insurance_sup',
      designation: 'Senior Motor Insurance Advisor',
      dob: '1993-11-08',
      gender: 'Female',
      address: '4th Block, Koramangala',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560034',
      assignedZone: 'Bengaluru Metro',
      employmentType: 'Full-Time',
      workShift: 'General (9 AM - 6 PM)',
      joiningDate: '2024-05-01',
      experienceYears: 6,
      idProofType: 'PAN',
      idProofNumber: 'BGHPD9912K',
      irdaiLicenseNo: 'POSP-2026-44812',
      reportingManager: 'Rajeshwari Iyer',
      emergencyContact: { name: 'Sandeep Deshmukh', relation: 'Brother', phone: '9880445566' },
      isActive: true,
    },
    {
      _id: 'demo-tech',
      employeeCode: 'FIC-TECH-201',
      name: 'Rajesh Kumar',
      email: 'tech@ficcccp.in',
      phone: '9000000006',
      role: 'technician',
      designation: 'Senior Diagnostics Technician',
      dob: '1995-02-22',
      gender: 'Male',
      address: 'HAL 2nd Stage, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar', franchiseCode: 'FIC-FR-001' },
      skills: ['Periodic Maintenance', 'Engine Diagnostics', 'AC & Cooling', 'Foam & Interior Detailing'],
      employmentType: 'Full-Time',
      workShift: 'Morning (8 AM - 5 PM)',
      joiningDate: '2024-07-10',
      experienceYears: 5,
      idProofType: 'Aadhaar',
      idProofNumber: 'XXXX-XXXX-6429',
      drivingLicenseNo: 'KA0320180044120',
      payoutUpiId: 'rajesh.tech@okicici',
      emergencyContact: { name: 'Suresh Kumar', relation: 'Father', phone: '9740118899' },
      isActive: true,
      isOnDuty: true,
    },
  ],
  customers: [
    {
      _id: 'demo-customer',
      name: 'Arjun Mehta',
      email: 'arjun@example.com',
      phone: '9880112233',
      role: 'customer',
      city: 'Bengaluru',
      pincode: '560038',
      primaryVehicle: { regNumber: 'KA 03 MN 4821', fuelType: 'Petrol' },
      referralCode: 'FIC-CUST-1021',
      referredByCode: '',
      isActive: true,
      createdAt: new Date(Date.now() - 86400000 * 20).toISOString(),
    },
    {
      _id: 'cust-02',
      name: 'Priya Nair',
      email: 'priya.nair@example.com',
      phone: '9900245811',
      role: 'customer',
      city: 'Bengaluru',
      pincode: '560034',
      primaryVehicle: { regNumber: 'KA 05 JK 8821', fuelType: 'Diesel' },
      referralCode: 'FIC-CUST-1088',
      referredByCode: 'FIC-CUST-1021',
      isActive: true,
      createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
    },
  ],
  insuranceLeads: [
    {
      _id: 'ins-01',
      leadCode: 'INS-493',
      customerName: 'Ananya Rao',
      customerPhone: '9845123490',
      vehicleRegNo: 'KA-02-MG-5518',
      vehicleModel: 'Hyundai i20 Asta',
      inquiryType: 'Comprehensive Renewal',
      insurerName: 'HDFC ERGO',
      policyType: 'Comprehensive',
      estimatedPremium: 14800,
      policyNumber: 'POL-2026-88412',
      status: 'policy_issued',
      referredByTechId: { _id: 'demo-tech', name: 'Rajesh Kumar', phone: '9000000006' },
      franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar' },
      lockedRewardAmount: 500,
      assignedSupId: { _id: 'demo-insurancesup', name: 'Meera Deshmukh' },
      notes: 'Zero-dep renewal closed with NCB protection.',
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'ins-02',
      leadCode: 'INS-494',
      customerName: 'Arjun Mehta',
      customerPhone: '9880112233',
      vehicleRegNo: 'KA-01-MG-4410',
      vehicleModel: 'Hyundai Creta SX',
      inquiryType: 'Zero-Dep Add-on',
      insurerName: 'ICICI Lombard',
      policyType: 'Comprehensive',
      estimatedPremium: 18900,
      status: 'new',
      referredByTechId: { _id: 'demo-tech', name: 'Rajesh Kumar', phone: '9000000006' },
      franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar' },
      lockedRewardAmount: 400,
      assignedSupId: { _id: 'demo-insurancesup', name: 'Meera Deshmukh' },
      notes: 'Referred during 40-point periodic service inspection.',
      createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  vehicles: [
    {
      _id: 'veh-01',
      ownerId: 'demo-customer',
      registrationNumber: 'KA-01-MG-4410',
      make: 'Hyundai',
      model: 'Creta SX',
      year: 2023,
      fuelType: 'Petrol',
      transmission: 'Automatic',
      color: 'Phantom Black',
      createdAt: new Date(Date.now() - 86400000 * 40).toISOString(),
    },
    {
      _id: 'veh-02',
      ownerId: 'demo-customer',
      registrationNumber: 'KA-03-AB-9021',
      make: 'Maruti Suzuki',
      model: 'Baleno Alpha',
      year: 2022,
      fuelType: 'Petrol',
      transmission: 'Manual',
      color: 'Nexa Blue',
      createdAt: new Date(Date.now() - 86400000 * 18).toISOString(),
    },
  ],
  estimates: [
    {
      _id: 'est-01',
      bookingId: 'bk-01',
      technicianId: 'demo-tech',
      technicianName: 'Rajesh Kumar',
      items: [
        { name: 'Front Brake Pad Set (OEM)', price: 2450, qty: 1 },
        { name: 'Cabin AC HEPA Filter', price: 650, qty: 1 },
      ],
      totalAmount: 3100,
      notes: 'Front pads worn to 2mm — recommended replacement before highway drive.',
      status: 'pending',
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
  ],
  emergencyBookings: [
    {
      _id: 'sos-01',
      ticketCode: 'SOS-2026-101',
      customerId: 'demo-customer',
      customerName: 'Arjun Mehta',
      customerPhone: '9880112233',
      vehicleModel: 'Hyundai Creta SX',
      vehicleRegNo: 'KA-01-MG-4410',
      issueType: 'Dead Battery',
      locationText: '100 Feet Road, Indiranagar (Near Metro Station)',
      pincode: '560038',
      notes: 'Car refuses to crank after parking for 3 hours.',
      franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar', franchiseCode: 'FIC-FR-001' },
      assignedTechId: { _id: 'demo-tech', name: 'Rajesh Kumar', phone: '9000000006' },
      assignedTechName: 'Rajesh Kumar',
      etaMinutes: 20,
      status: 'dispatched',
      createdAt: new Date(Date.now() - 1800000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  franchiseInventory: [
    {
      _id: 'inv-01',
      franchiseId: 'fr-01',
      productName: '5W-30 Synthetic Engine Oil (1L)',
      category: 'Lubricants',
      quantity: 32,
      unit: 'L',
      purchasePrice: 620,
      supplier: 'FIC Central Supply',
      minStock: 10,
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'inv-02',
      franchiseId: 'fr-01',
      productName: 'Ceramic Coating Kit 9H',
      category: 'Detailing',
      quantity: 4,
      unit: 'kit',
      purchasePrice: 3800,
      supplier: 'FIC Central Supply',
      minStock: 6,
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'inv-03',
      franchiseId: 'fr-01',
      productName: 'R134a AC Refrigerant Cylinder',
      category: 'AC & Cooling',
      quantity: 9,
      unit: 'cyl',
      purchasePrice: 1450,
      supplier: 'FIC Central Supply',
      minStock: 4,
      updatedAt: new Date().toISOString(),
    },
  ],
  insuranceCatalogPlans: [
    {
      _id: 'plan-01',
      insurerName: 'HDFC ERGO',
      planTitle: 'Comprehensive Shield Zero-Dep',
      planCategory: 'Comprehensive',
      brand: 'Hyundai',
      carType: 'SUV',
      model: 'Creta',
      fuelType: 'Petrol',
      indicativeAmount: 16499,
      idvRange: '₹9.5L – ₹12.5L',
      commissionPercent: 14,
      cashlessGarages: 6800,
      claimSettlementRatio: '98.4%',
      features: ['Zero Depreciation Cover', '24x7 Roadside Assistance', 'Engine & Gearbox Protect', 'Cashless at all FIC Garages'],
      isActive: true,
      showOnLanding: true,
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'plan-02',
      insurerName: 'ICICI Lombard',
      planTitle: 'Complete Car Protect Plus',
      planCategory: 'Comprehensive',
      brand: 'Maruti Suzuki',
      carType: 'Hatchback',
      model: 'Baleno',
      fuelType: 'Petrol',
      indicativeAmount: 9850,
      idvRange: '₹6.2L – ₹8.0L',
      commissionPercent: 12,
      cashlessGarages: 5900,
      claimSettlementRatio: '97.9%',
      features: ['Consumables Cover', 'Key & Lock Replacement', 'Instant Digital Policy', 'NCB Protection'],
      isActive: true,
      showOnLanding: true,
      updatedAt: new Date().toISOString(),
    },
    {
      _id: 'plan-03',
      insurerName: 'Bajaj Allianz',
      planTitle: 'Drive Assure Economy TP',
      planCategory: 'Third-Party',
      brand: 'Tata',
      carType: 'SUV',
      model: 'Nexon',
      fuelType: 'Diesel',
      indicativeAmount: 3416,
      idvRange: 'Statutory Liability',
      commissionPercent: 8,
      cashlessGarages: 4500,
      claimSettlementRatio: '97.2%',
      features: ['Mandatory Third-Party Cover', 'Personal Accident ₹15L', 'Fast Online Renewal'],
      isActive: true,
      showOnLanding: true,
      updatedAt: new Date().toISOString(),
    },
  ],
  insuranceApplications: [
    {
      _id: 'iapp-01',
      applicationCode: 'INS-APP-2026-101',
      customerName: 'Arjun Mehta',
      customerPhone: '9880112233',
      customerEmail: 'arjun@example.com',
      vehicleRegNo: 'KA-01-MG-4410',
      brand: 'Hyundai',
      model: 'Creta SX',
      fuelType: 'Petrol',
      planTitle: 'Comprehensive Shield Zero-Dep',
      insurerName: 'HDFC ERGO',
      indicativeAmount: 16499,
      status: 'under_review',
      notes: 'Requested zero-dep + engine protect add-on.',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  carModelPolicies: [
    {
      _id: 'cmp-01',
      brand: 'Hyundai',
      model: 'Creta',
      carType: 'SUV',
      fuelType: 'Petrol',
      insurerName: 'HDFC ERGO',
      basePremium: 16499,
      zeroDepAddon: 2400,
      commissionRate: 14,
      isActive: true,
    },
    {
      _id: 'cmp-02',
      brand: 'Maruti Suzuki',
      model: 'Baleno',
      carType: 'Hatchback',
      fuelType: 'Petrol',
      insurerName: 'ICICI Lombard',
      basePremium: 9850,
      zeroDepAddon: 1600,
      commissionRate: 12,
      isActive: true,
    },
  ],
  insuranceAdminReports: [
    {
      _id: 'irep-01',
      reportCode: 'INS-RPT-2026-01',
      reportPeriod: 'Current Week',
      policiesIssued: 12,
      totalPremiumVolume: 178400,
      commissionEarned: 21408,
      techReferralPayouts: 4800,
      notes: 'Strong renewal conversion from Indiranagar workshop referrals.',
      submittedBy: { _id: 'demo-insurancesup', name: 'Meera Deshmukh' },
      status: 'submitted',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ],
  auditLogs: [
    {
      _id: 'aud-01',
      actorId: { _id: 'demo-admin', name: 'Rajeshwari Nair (Admin)', role: 'admin' },
      actorRole: 'admin',
      action: 'SYSTEM_DEMO_MODE',
      entityType: 'PlatformSettings',
      entityId: 'global_config',
      details: 'Running with offline demo dataset (no MongoDB URI connected)',
      createdAt: new Date().toISOString(),
    },
  ],
};

// Only intercept when MongoDB is NOT connected
router.use((req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  if (req.path === '/health' || req.path.startsWith('/auth')) return next();
  return next('route');
});

// Separate sub-router actually handling offline requests
const offlineHandler = express.Router();

// Public catalog & discovery endpoints (no JWT required)
offlineHandler.get('/public/catalog', (req, res) => ok(res, 'Service catalog fetched', state.catalog));

offlineHandler.get('/services/master', (req, res) => ok(res, 'Master service catalog', state.catalog));

offlineHandler.get('/services/public', (req, res) => {
  const verified = state.franchises.filter((f) => f.kycStatus === 'verified' && f.isActive !== false);
  const items = state.catalog
    .filter((s) => s.isActive !== false)
    .map((s) => {
      const centers = verified.map((f) => ({
        franchiseServiceId: `${f._id}_${s._id}`,
        franchiseId: f._id,
        serviceCenterId: f._id,
        centerName: f.garageName || f.workshopName || 'CCCP Service Hub',
        city: f.city || '',
        address: f.address || '',
        pincode: f.pincode || '',
        phone: f.phone || '+91 80 4123 9000',
        price: Number(s.basePrice || s.price || 999),
        estimatedDuration: `${s.estimatedDurationMins || 90} mins`,
        availability: true,
      }));
      return {
        id: String(s._id),
        _id: s._id,
        masterServiceId: s._id,
        name: s.serviceName || s.name,
        category: s.categoryName || s.category || 'General Service',
        shortDesc: s.description || `${s.categoryName || s.category || 'Car'} service`,
        description: s.description || '',
        image: s.image || '/images/service-center.jpg',
        vehicleType: 'Four Wheeler',
        duration: `${s.estimatedDurationMins || 90} mins`,
        startingPrice: Number(s.basePrice || s.price || 999),
        price: Number(s.basePrice || s.price || 999),
        doorstepCharge: Number(s.doorstepCharge || 0),
        centers,
      };
    });

  const approvedFrServices = ensureOfflineFranchiseServices().filter(
    (fs) => fs.approvalStatus === 'Approved' && fs.isActive === true && fs.availability !== false
  );
  approvedFrServices.forEach((fs) => {
    const f = verified.find((x) => x._id === fs.franchiseId);
    if (!f) return;
    items.push({
      id: String(fs._id),
      _id: fs._id,
      masterServiceId: fs.masterServiceId || fs._id,
      name: fs.serviceName,
      category: fs.category || 'General Service',
      shortDesc: fs.description || `${fs.category || 'Car'} service`,
      description: fs.description || '',
      image: fs.serviceImage || '/images/service-center.jpg',
      vehicleType: fs.vehicleType || 'Four Wheeler',
      duration: fs.estimatedDuration || '90 mins',
      startingPrice: Number(fs.price || 0),
      price: Number(fs.price || 0),
      doorstepCharge: 0,
      centers: [{
        franchiseServiceId: String(fs._id),
        franchiseId: f._id,
        serviceCenterId: f._id,
        centerName: f.garageName || f.workshopName || 'CCCP Service Hub',
        city: f.city || '',
        address: f.address || '',
        pincode: f.pincode || '',
        phone: f.phone || '+91 80 4123 9000',
        price: Number(fs.price || 0),
        estimatedDuration: fs.estimatedDuration || '90 mins',
        availability: true,
      }],
    });
  });
  return ok(res, 'Published services', items);
});

offlineHandler.get('/services/center/:centerId', (req, res) => {
  const { centerId } = req.params;
  const franchise = state.franchises.find(
    (f) => String(f._id) === String(centerId) && f.kycStatus === 'verified' && f.isActive !== false
  );
  if (!franchise) return ok(res, 'Center services', []);
  const rows = state.catalog
    .filter((s) => s.isActive !== false)
    .map((s) => ({
      _id: `${franchise._id}_${s._id}`,
      id: `${franchise._id}_${s._id}`,
      masterServiceId: s._id,
      franchiseId: franchise._id,
      serviceCenterId: franchise._id,
      serviceName: s.serviceName || s.name,
      name: s.serviceName || s.name,
      category: s.categoryName || s.category || 'General Service',
      description: s.description || '',
      price: Number(s.basePrice || s.price || 999),
      estimatedDuration: `${s.estimatedDurationMins || 90} mins`,
      estimatedDurationMins: s.estimatedDurationMins || 90,
      serviceImage: s.image || '/images/service-center.jpg',
      approvalStatus: 'Approved',
      isActive: true,
      availability: true,
    }));
  return ok(res, 'Center services', rows);
});

// Franchise-managed Services (Offline Demo parity with routes/services.js)
function ensureOfflineFranchiseServices() {
  if (!Array.isArray(state.franchiseServices)) {
    state.franchiseServices = [];
    const fr = state.franchises[0];
    if (fr) {
      state.catalog.slice(0, 4).forEach((s, idx) => {
        state.franchiseServices.push({
          _id: `fsrv-${fr._id}-${idx + 1}`,
          franchiseId: fr._id,
          masterServiceId: s._id,
          serviceName: s.serviceName || s.name,
          category: s.categoryName || s.category || 'Periodic Maintenance',
          description: s.description || '',
          price: Number(s.basePrice || s.price || 999),
          vehicleType: 'Four Wheeler',
          estimatedDuration: `${s.estimatedDurationMins || 90} mins`,
          serviceImage: s.image || '',
          approvalStatus: 'Approved',
          isActive: true,
          availability: true,
          rejectionReason: '',
          createdAt: new Date(Date.now() - 86400000 * (idx + 2)).toISOString(),
          updatedAt: new Date().toISOString(),
        });
      });
    }
  }
  return state.franchiseServices;
}

function buildFranchiseServiceStats(list) {
  return {
    total: list.length,
    active: list.filter((s) => s.approvalStatus === 'Approved' && s.isActive !== false && s.availability !== false).length,
    pending: list.filter((s) => s.approvalStatus === 'Pending').length,
    inactive: list.filter((s) => s.isActive === false || s.availability === false).length,
    rejected: list.filter((s) => s.approvalStatus === 'Rejected').length,
  };
}

offlineHandler.get('/services/franchise', verifyJWT, authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const all = ensureOfflineFranchiseServices();
  const fId = req.user.role === 'franchise_owner' ? req.user.franchiseId : (req.query.franchiseId || req.user.franchiseId || null);
  const franchise = fId ? state.franchises.find((f) => f._id === fId) : state.franchises[0];
  const services = fId ? all.filter((s) => s.franchiseId === fId) : all;
  return ok(res, 'Franchise services', {
    franchise: franchise || null,
    services,
    stats: buildFranchiseServiceStats(services),
  });
});

offlineHandler.post('/services/franchise', verifyJWT, authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const all = ensureOfflineFranchiseServices();
  const fId = req.user.role === 'franchise_owner' ? req.user.franchiseId : (req.body?.franchiseId || req.user.franchiseId || state.franchises[0]?._id);
  if (!fId) return fail(res, 'No franchise linked to this account', 403);
  const body = req.body || {};
  const serviceName = String(body.serviceName || body.name || '').trim();
  const price = Number(body.price);
  if (!serviceName || !Number.isFinite(price) || price <= 0) {
    return fail(res, 'Service name and a positive price are required', 400);
  }
  const isDraft = Boolean(body.isDraft);
  const created = {
    _id: `fsrv-${Date.now()}-${Math.floor(Math.random() * 99)}`,
    franchiseId: fId,
    masterServiceId: body.masterServiceId || null,
    serviceName,
    category: String(body.category || 'Periodic Maintenance').trim(),
    description: String(body.description || '').trim(),
    price,
    vehicleType: String(body.vehicleType || 'Four Wheeler').trim(),
    estimatedDuration: String(body.estimatedDuration || '90 mins').trim(),
    serviceImage: String(body.serviceImage || '').trim(),
    approvalStatus: isDraft ? 'Draft' : 'Pending',
    isActive: false,
    availability: body.availability !== false,
    rejectionReason: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  all.unshift(created);
  emitRealtimeEvent({
    event: 'service:updated',
    data: { action: 'created', service: created },
    franchiseIds: [fId],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, isDraft ? 'Service saved as draft' : 'Service submitted for approval', created, 201);
});

offlineHandler.patch('/services/franchise/:id', verifyJWT, authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const all = ensureOfflineFranchiseServices();
  const srv = all.find((s) => s._id === req.params.id);
  if (!srv) return fail(res, 'Service not found', 404);
  if (req.user.role === 'franchise_owner' && req.user.franchiseId && srv.franchiseId !== req.user.franchiseId) {
    return fail(res, 'Forbidden: Service belongs to another franchise', 403);
  }
  const body = req.body || {};
  if (typeof body.serviceName === 'string' && body.serviceName.trim()) srv.serviceName = body.serviceName.trim();
  if (typeof body.category === 'string' && body.category.trim()) srv.category = body.category.trim();
  if (typeof body.description === 'string') srv.description = body.description.trim();
  if (body.price !== undefined && Number.isFinite(Number(body.price)) && Number(body.price) > 0) srv.price = Number(body.price);
  if (typeof body.vehicleType === 'string' && body.vehicleType.trim()) srv.vehicleType = body.vehicleType.trim();
  if (typeof body.estimatedDuration === 'string' && body.estimatedDuration.trim()) srv.estimatedDuration = body.estimatedDuration.trim();
  if (typeof body.availability === 'boolean') srv.availability = body.availability;
  if (body.isDraft) {
    srv.approvalStatus = 'Draft';
    srv.isActive = false;
  } else if (body.resubmit || srv.approvalStatus === 'Approved') {
    if (body.resubmit) {
      srv.approvalStatus = 'Pending';
      srv.isActive = false;
      srv.rejectionReason = '';
    }
  }
  srv.updatedAt = new Date().toISOString();
  emitRealtimeEvent({
    event: 'service:updated',
    data: { action: 'updated', service: srv },
    franchiseIds: [srv.franchiseId],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'Service updated', srv);
});

offlineHandler.patch('/services/franchise/:id/availability', verifyJWT, authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const all = ensureOfflineFranchiseServices();
  const srv = all.find((s) => s._id === req.params.id);
  if (!srv) return fail(res, 'Service not found', 404);
  if (req.user.role === 'franchise_owner' && req.user.franchiseId && srv.franchiseId !== req.user.franchiseId) {
    return fail(res, 'Forbidden: Service belongs to another franchise', 403);
  }
  srv.availability = Boolean(req.body?.availability);
  srv.updatedAt = new Date().toISOString();
  emitRealtimeEvent({
    event: 'service:updated',
    data: { action: 'availability', service: srv },
    franchiseIds: [srv.franchiseId],
    roles: ['admin', 'service_sup', 'customer'],
  });
  return ok(res, 'Service availability updated', srv);
});

offlineHandler.delete('/services/franchise/:id', verifyJWT, authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const all = ensureOfflineFranchiseServices();
  const idx = all.findIndex((s) => s._id === req.params.id);
  if (idx === -1) return fail(res, 'Service not found', 404);
  const srv = all[idx];
  if (req.user.role === 'franchise_owner' && req.user.franchiseId && srv.franchiseId !== req.user.franchiseId) {
    return fail(res, 'Forbidden: Service belongs to another franchise', 403);
  }
  all.splice(idx, 1);
  emitRealtimeEvent({
    event: 'service:updated',
    data: { action: 'deleted', serviceId: srv._id },
    franchiseIds: [srv.franchiseId],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'Service deleted', { _id: srv._id });
});

offlineHandler.get('/services/admin', verifyJWT, authorizeRoles('admin', 'service_sup'), (req, res) => {
  const all = ensureOfflineFranchiseServices();
  const statusFilter = String(req.query.status || '').trim();
  const list = statusFilter ? all.filter((s) => s.approvalStatus === statusFilter) : all;
  return ok(res, 'All franchise services', list);
});

offlineHandler.patch('/services/admin/:id/approve', verifyJWT, authorizeRoles('admin', 'service_sup'), (req, res) => {
  const all = ensureOfflineFranchiseServices();
  const srv = all.find((s) => s._id === req.params.id);
  if (!srv) return fail(res, 'Service not found', 404);
  srv.approvalStatus = 'Approved';
  srv.isActive = true;
  srv.rejectionReason = '';
  srv.updatedAt = new Date().toISOString();
  emitRealtimeEvent({
    event: 'service:updated',
    data: { action: 'approved', service: srv },
    franchiseIds: [srv.franchiseId],
    roles: ['admin', 'service_sup', 'customer'],
  });
  pushOfflineNotification({
    targetRole: 'franchise_owner',
    title: `Service Approved (${srv.serviceName})`,
    body: `Your service "${srv.serviceName}" is now live for customers.`,
    category: 'service',
  });
  return ok(res, 'Service approved and published', srv);
});

offlineHandler.patch('/services/admin/:id/reject', verifyJWT, authorizeRoles('admin', 'service_sup'), (req, res) => {
  const all = ensureOfflineFranchiseServices();
  const srv = all.find((s) => s._id === req.params.id);
  if (!srv) return fail(res, 'Service not found', 404);
  srv.approvalStatus = 'Rejected';
  srv.isActive = false;
  srv.rejectionReason = String(req.body?.reason || req.body?.rejectionReason || 'Needs more detail').trim();
  srv.updatedAt = new Date().toISOString();
  emitRealtimeEvent({
    event: 'service:updated',
    data: { action: 'rejected', service: srv },
    franchiseIds: [srv.franchiseId],
    roles: ['admin', 'service_sup'],
  });
  pushOfflineNotification({
    targetRole: 'franchise_owner',
    title: `Service Rejected (${srv.serviceName})`,
    body: `Reason: ${srv.rejectionReason}`,
    category: 'service',
  });
  return ok(res, 'Service rejected', srv);
});

offlineHandler.patch('/services/admin/:id/status', verifyJWT, authorizeRoles('admin', 'service_sup'), (req, res) => {
  const all = ensureOfflineFranchiseServices();
  const srv = all.find((s) => s._id === req.params.id);
  if (!srv) return fail(res, 'Service not found', 404);
  if (srv.approvalStatus !== 'Approved') return fail(res, 'Only approved services can be activated or deactivated', 400);
  srv.isActive = Boolean(req.body?.isActive);
  srv.updatedAt = new Date().toISOString();
  emitRealtimeEvent({
    event: 'service:updated',
    data: { action: 'status', service: srv },
    franchiseIds: [srv.franchiseId],
    roles: ['admin', 'service_sup', 'customer'],
  });
  return ok(res, 'Service status updated', srv);
});

offlineHandler.get('/services/available-centers', (req, res) => {
  const pincode = String(req.query.pincode || '').replace(/\D/g, '').slice(0, 6);
  const serviceName = String(req.query.serviceName || '').trim().toLowerCase();
  const city = String(req.query.city || '').trim().toLowerCase();
  const verified = state.franchises.filter((f) => f.kycStatus === 'verified' && f.isActive !== false);
  const matchedSvc = state.catalog.find(
    (s) => serviceName && String(s.serviceName || s.name || '').toLowerCase() === serviceName
  );
  const centers = verified
    .filter((f) => {
      if (!pincode && !city) return true;
      const pins = [f.pincode, ...(f.approvedPincodes || [])].map((p) => String(p || '').trim());
      if (pincode && pins.includes(pincode)) return true;
      if (city && String(f.city || '').toLowerCase() === city) return true;
      return !pincode;
    })
    .map((f) => {
      const pins = [f.pincode, ...(f.approvedPincodes || [])].map((p) => String(p || '').trim());
      return {
        id: String(f._id),
        franchiseServiceId: matchedSvc ? `${f._id}_${matchedSvc._id}` : String(f._id),
        name: f.garageName || f.workshopName || 'CCCP Service Hub',
        address: f.address || '',
        city: f.city || '',
        district: f.district || '',
        state: f.state || '',
        pincode: f.pincode || '',
        phone: f.phone || '+91 80 4123 9000',
        serviceName: matchedSvc?.serviceName || matchedSvc?.name || serviceName || 'Car Service',
        price: Number(matchedSvc?.basePrice || 1499),
        estimatedDuration: `${matchedSvc?.estimatedDurationMins || 90} mins`,
        exactPincodeMatch: Boolean(pincode && pins.includes(pincode)),
      };
    });
  centers.sort((a, b) => Number(b.exactPincodeMatch) - Number(a.exactPincodeMatch));
  return ok(res, 'Available centers for service', centers);
});

offlineHandler.get('/public/service-centers', (req, res) => {
  const pincode = String(req.query.pincode || '').trim();
  const city = String(req.query.city || '').trim().toLowerCase();
  const franchises = state.franchises.filter((f) => f.kycStatus === 'verified' && f.isActive !== false);
  const mapped = franchises.map((f) => ({
    id: String(f._id),
    _id: f._id,
    name: f.garageName || f.workshopName || 'CCCP Service Hub',
    address: f.address || '',
    city: f.city || '',
    district: f.district || '',
    state: f.state || '',
    pincode: f.pincode || '',
    phone: f.phone || '+91 80 4123 9000',
    rating: f.rating || 4.8,
    hours: f.hours || '08:30 AM - 08:00 PM',
    pickupDrop: Array.isArray(f.supportedModes) ? f.supportedModes.includes('doorstep') : true,
    services: f.authorizedServices || [],
    isOpen: true,
    distanceKm: pincode && f.pincode === pincode ? 1.5 : null,
  }));
  if (pincode || city) {
    mapped.sort((a, b) => {
      const aScore = (pincode && a.pincode === pincode ? 3 : 0) + (city && a.city.toLowerCase() === city ? 1 : 0);
      const bScore = (pincode && b.pincode === pincode ? 3 : 0) + (city && b.city.toLowerCase() === city ? 1 : 0);
      return bScore - aScore;
    });
  }
  return ok(res, 'Service centers fetched', mapped);
});

offlineHandler.get('/public/available-slots', (req, res) => {
  const franchiseId = String(req.query.franchiseId || '').trim();
  const date = String(req.query.date || '').trim();
  if (!franchiseId || !date) {
    return fail(res, 'franchiseId and date are required', 400);
  }
  const bookedSet = new Set(
    state.bookings
      .filter(
        (b) =>
          String(b.franchiseId?._id || b.franchiseId || '') === franchiseId &&
          String(b.scheduledDate || '') === date &&
          !['cancelled', 'awaiting_payment'].includes(b.status)
      )
      .map((b) => String(b.timeSlot || b.scheduledSlot || '').trim())
      .filter(Boolean)
  );
  const slots = OFFLINE_DEFAULT_SLOTS.map((slot) => ({ slot, available: !bookedSet.has(slot) }));
  return ok(res, 'Available slots fetched', {
    franchiseId,
    date,
    bookedSlots: Array.from(bookedSet),
    availableSlots: slots.filter((s) => s.available).map((s) => s.slot),
    slots,
  });
});

offlineHandler.get('/membership-plans', (req, res) => {
  const active = (state.membershipPlans || []).filter((p) => p.isActive !== false);
  return ok(res, 'Membership plans', active);
});

offlineHandler.get('/membership-plans/:id', (req, res) => {
  const plan = (state.membershipPlans || []).find((p) => p._id === req.params.id);
  if (!plan) return fail(res, 'Membership plan not found', 404);
  return ok(res, 'Membership plan', plan);
});

offlineHandler.get('/public/franchises-by-pincode', (req, res) => {
  const pincode = String(req.query.pincode || '').trim();
  const mode = String(req.query.mode || '').trim();
  const verified = state.franchises.filter((f) => f.kycStatus === 'verified' && f.isActive !== false);
  let matched = verified;
  if (pincode) {
    matched = verified.filter(
      (f) => f.pincode === pincode || (Array.isArray(f.approvedPincodes) && f.approvedPincodes.includes(pincode))
    );
  }
  if (mode) {
    matched = matched.filter((f) => !Array.isArray(f.supportedModes) || f.supportedModes.includes(mode));
  }
  return ok(res, matched.length ? 'Eligible franchises fetched' : 'No verified franchises in this pincode', matched);
});

offlineHandler.get('/vehicles/master-options', (req, res) => {
  const brands = ['Hyundai', 'Maruti Suzuki', 'Tata', 'Honda', 'Mahindra', 'Toyota', 'Kia'];
  const carTypes = ['Hatchback', 'Sedan', 'SUV', 'MUV', 'EV'];
  const models = ['Creta', 'i20', 'Baleno', 'Swift', 'Nexon', 'City', 'XUV700', 'Innova', 'Seltos'];
  const fuelTypes = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];
  return ok(res, 'Vehicle master options fetched', { brands, carTypes, models, fuelTypes });
});

offlineHandler.get('/public/insurance-plans', (req, res) => {
  const active = state.insuranceCatalogPlans.filter((p) => p.isActive && p.showOnLanding !== false);
  return ok(res, 'Published multi-insurer plans fetched', active);
});

offlineHandler.get('/public/insurance-policies', (req, res) => {
  return ok(res, 'Insurance policies fetched', state.carModelPolicies);
});

offlineHandler.post('/public/insurance-quote', (req, res) => {
  const body = req.body || {};
  if (!body.customerPhone || !body.vehicleRegNo) return fail(res, 'Mobile and Vehicle Reg No. are required');
  const lead = {
    _id: `ins-${Date.now()}`,
    leadCode: `INS-${500 + state.insuranceLeads.length}`,
    customerName: String(body.customerName || 'Website Visitor').trim(),
    customerPhone: String(body.customerPhone).trim(),
    vehicleRegNo: String(body.vehicleRegNo).trim().toUpperCase(),
    vehicleModel: String(body.vehicleModel || '').trim(),
    inquiryType: String(body.inquiryType || 'Renewal'),
    status: 'new',
    lockedRewardAmount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.insuranceLeads.unshift(lead);
  return ok(res, 'Insurance quote request received', lead, 201);
});

offlineHandler.post('/public/insurance-apply', (req, res) => {
  const body = req.body || {};
  if (!body.customerName || !body.customerPhone || !body.vehicleRegNo) {
    return fail(res, 'Name, Mobile, and Car Reg No. are required');
  }
  const lead = {
    _id: `ins-${Date.now()}`,
    leadCode: `INS-${530 + state.insuranceLeads.length}`,
    customerName: String(body.customerName).trim(),
    customerPhone: String(body.customerPhone).trim(),
    vehicleRegNo: String(body.vehicleRegNo).trim().toUpperCase(),
    vehicleModel: String(body.vehicleModel || '').trim(),
    inquiryType: String(body.inquiryType || 'Comprehensive'),
    insurerName: String(body.insurerName || 'HDFC ERGO'),
    estimatedPremium: Number(body.indicativeAmount || 12500),
    notes: String(body.notes || '').trim(),
    status: 'new',
    lockedRewardAmount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.insuranceLeads.unshift(lead);
  return ok(res, 'Insurance application submitted', lead, 201);
});

offlineHandler.post('/public/insurance-applications', (req, res) => {
  const body = req.body || {};
  const customerName = String(body.customerName || body.fullName || '').trim();
  const customerPhone = String(body.customerPhone || body.phone || '').trim();
  const vehicleRegNo = String(body.vehicleRegNo || body.vehicleReg || body.registrationNumber || '').trim().toUpperCase();
  if (!customerName || !customerPhone) return fail(res, 'Customer name and phone are required');

  const app = {
    _id: `iapp-${Date.now()}`,
    applicationCode: `INS-APP-2026-${String(101 + state.insuranceApplications.length).padStart(3, '0')}`,
    customerName,
    customerPhone,
    customerEmail: String(body.customerEmail || body.email || '').trim(),
    vehicleRegNo: vehicleRegNo || 'NEW-VEHICLE',
    brand: String(body.brand || body.vehicleBrand || '').trim(),
    model: String(body.model || body.vehicleModel || '').trim(),
    fuelType: String(body.fuelType || 'Petrol').trim(),
    planTitle: String(body.planTitle || body.policyType || 'Comprehensive Car Cover').trim(),
    insurerName: String(body.insurerName || 'HDFC ERGO').trim(),
    indicativeAmount: Number(body.indicativeAmount || body.estimatedPremium || 14500),
    status: 'under_review',
    notes: String(body.notes || '').trim(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.insuranceApplications.unshift(app);
  // Also create a synced lead so Insurance Supervisor & Admin see it immediately
  state.insuranceLeads.unshift({
    _id: `ins-${Date.now() + 1}`,
    leadCode: `INS-${540 + state.insuranceLeads.length}`,
    customerName,
    customerPhone,
    vehicleRegNo: app.vehicleRegNo,
    vehicleModel: `${app.brand} ${app.model}`.trim() || 'Car Policy Inquiry',
    inquiryType: app.planTitle,
    insurerName: app.insurerName,
    policyType: body.policyType || 'Comprehensive',
    estimatedPremium: app.indicativeAmount,
    status: 'new',
    lockedRewardAmount: 0,
    notes: app.notes,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
  });
  return ok(res, 'Insurance application submitted to Insurance Supervisor', app, 201);
});

offlineHandler.post('/emergency-bookings', (req, res) => {
  const body = req.body || {};
  const customerName = String(body.customerName || req.user?.name || '').trim();
  const customerPhone = String(body.customerPhone || body.phone || req.user?.mobile || req.user?.phone || '').trim();
  const vehicleModel = String(body.vehicleModel || [body.vehicleMake, body.vehicleModel].filter(Boolean).join(' ') || '').trim();
  const locationText = String(body.locationText || body.location || body.address || '').trim();
  const pincode = String(body.pincode || body.pinCode || '').replace(/\D/g, '').slice(0, 6);
  const vehicleRegNo = String(body.vehicleRegNo || body.vehicleReg || '').trim().toUpperCase();
  const issueType = String(body.issueType || body.serviceType || 'Engine Breakdown');
  const idempotencyKey = String(body.idempotencyKey || req.headers['idempotency-key'] || '').trim().slice(0, 128);
  const latitude = body.latitude !== undefined && body.latitude !== null && Number.isFinite(Number(body.latitude)) ? Number(body.latitude) : null;
  const longitude = body.longitude !== undefined && body.longitude !== null && Number.isFinite(Number(body.longitude)) ? Number(body.longitude) : null;

  if (!customerName || !customerPhone || !vehicleModel || !locationText) {
    return fail(res, 'Name, phone, vehicle model, and location are required');
  }

  if (idempotencyKey) {
    const existingByKey = state.emergencyBookings.find((e) => e.idempotencyKey === idempotencyKey);
    if (existingByKey) {
      return ok(res, 'Emergency roadside assistance ticket already submitted', existingByKey);
    }
  }

  const twoMinsAgo = Date.now() - 2 * 60 * 1000;
  const recentDup = state.emergencyBookings.find(
    (e) =>
      e.customerPhone === customerPhone &&
      e.issueType === issueType &&
      String(e.vehicleRegNo || '') === vehicleRegNo &&
      ['pending', 'accepted', 'dispatched'].includes(e.status) &&
      new Date(e.createdAt).getTime() >= twoMinsAgo
  );
  if (recentDup) {
    return ok(res, 'Duplicate emergency request ignored; returning active ticket', recentDup);
  }

  const matchedFranchise =
    state.franchises.find(
      (f) => f.kycStatus === 'verified' && f.isActive !== false && (f.pincode === pincode || (f.approvedPincodes || []).includes(pincode))
    ) || state.franchises.find((f) => f.kycStatus === 'verified' && f.isActive !== false) || state.franchises[0];

  const created = {
    _id: `sos-${Date.now()}`,
    ticketCode: `SOS-2026-${String(101 + state.emergencyBookings.length).padStart(3, '0')}`,
    customerId: req.user?._id || body.customerId || null,
    customerName,
    customerPhone,
    vehicleModel,
    vehicleRegNo,
    issueType,
    locationText,
    pincode,
    latitude,
    longitude,
    idempotencyKey,
    notes: String(body.notes || '').trim(),
    franchiseId: matchedFranchise
      ? { _id: matchedFranchise._id, garageName: matchedFranchise.garageName, franchiseCode: matchedFranchise.franchiseCode, pincode: matchedFranchise.pincode, address: matchedFranchise.address }
      : null,
    assignedTechId: null,
    assignedTechName: '',
    etaMinutes: 25,
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.emergencyBookings.unshift(created);
  emitRealtimeEvent({
    event: 'emergency:created',
    data: created,
    userIds: created.customerId ? [created.customerId] : [],
    franchiseIds: matchedFranchise?._id ? [matchedFranchise._id] : [],
    roles: ['admin', 'service_sup'],
  });
  if (created.customerId) {
    pushOfflineCustomerNotification({
      userId: created.customerId,
      title: `SOS Ticket ${created.ticketCode} Created`,
      body: `Dispatched to ${matchedFranchise?.garageName || 'nearest CCCP hub'}. ETA ~${created.etaMinutes} mins.`,
      category: 'alert',
      priority: 'urgent',
    });
  }
  return ok(res, 'Emergency roadside ticket created & routed to nearest verified hub', created, 201);
});

// Protected routes below require valid JWT
offlineHandler.use(verifyJWT);

// Admin dashboard stats
offlineHandler.get('/admin/dashboard-stats', authorizeRoles('admin', 'service_sup', 'insurance_sup'), (req, res) => {
  const grossRevenue = state.ledgerEntries.filter((e) => e.direction === 'credit').reduce((s, e) => s + (e.grossAmount || 0), 0);
  const totalRoyalty = state.ledgerEntries.filter((e) => e.direction === 'credit').reduce((s, e) => s + (e.royaltyAmount || 0), 0);
  return ok(res, 'Admin stats fetched', {
    activeFranchises: state.franchises.filter((f) => f.kycStatus === 'verified').length,
    completedServices: state.bookings.filter((b) => ['completed', 'delivered'].includes(b.status)).length,
    policiesIssued: state.insuranceLeads.filter((l) => l.status === 'policy_issued').length,
    grossRevenue,
    totalRoyalty,
    openEscalations: state.reports.filter((r) => r.status === 'open').length,
    pendingKycs: state.franchises.filter((f) => f.kycStatus === 'pending').length,
    pendingPayouts: state.referralPayouts.filter((p) => p.payoutStatus === 'approved_pending_payout').length,
  });
});

// Franchises (omit heavy kycDocs from list; lazy-load via /:id/docs)
offlineHandler.get('/admin/franchises', authorizeRoles('admin', 'service_sup'), (req, res) =>
  ok(
    res,
    'Franchises fetched',
    state.franchises.map(({ kycDocs, ...rest }) => rest)
  )
);
offlineHandler.get('/admin/franchises/:id/docs', authorizeRoles('admin', 'service_sup'), (req, res) => {
  const f = state.franchises.find((x) => x._id === req.params.id);
  if (!f) return fail(res, 'Franchise not found', 404);
  return ok(res, 'Franchise documents fetched', {
    _id: f._id,
    kycDocs: f.kycDocs || {},
    panNumber: f.panNumber,
    aadhaarNumber: f.aadhaarNumber,
    gstin: f.gstin,
    tradeLicenseNo: f.tradeLicenseNo,
    bankDetails: f.bankDetails,
  });
});
offlineHandler.patch('/admin/franchises/:id/kyc', authorizeRoles('admin'), async (req, res) => {
  const f = state.franchises.find((x) => x._id === req.params.id);
  if (!f) return fail(res, 'Franchise not found', 404);
  const { kycStatus, rejectionReason, approvedPincodes, authorizedServices, supportedModes, royaltyRule } = req.body || {};
  if (kycStatus) f.kycStatus = kycStatus;
  if (rejectionReason !== undefined) f.rejectionReason = String(rejectionReason || '');
  if (Array.isArray(approvedPincodes)) f.approvedPincodes = approvedPincodes;
  if (Array.isArray(authorizedServices)) f.authorizedServices = authorizedServices;
  if (Array.isArray(supportedModes)) f.supportedModes = supportedModes;
  if (royaltyRule) f.royaltyRule = royaltyRule;

  if (f.kycStatus === 'verified' && !f.franchiseCode) {
    const verifiedCount = state.franchises.filter((x) => Boolean(x.franchiseCode)).length;
    f.franchiseCode = `FIC-FR-${String(verifiedCount + 1).padStart(3, '0')}`;
  }
  if (f.kycStatus === 'verified' && f.pincode) {
    if (!Array.isArray(f.approvedPincodes) || !f.approvedPincodes.includes(f.pincode)) {
      f.approvedPincodes = [...new Set([...(f.approvedPincodes || []), f.pincode])];
    }
    let pin = state.pincodes.find((p) => p.pincode === f.pincode);
    if (!pin) {
      pin = {
        _id: `pin-${Date.now()}`,
        state: f.state || 'Karnataka',
        district: f.district || f.city || '',
        city: f.city || '',
        pincode: f.pincode,
        isActive: true,
        mappedFranchises: [],
      };
      state.pincodes.push(pin);
    }
    if (!pin.mappedFranchises.some((m) => (m.franchiseId?._id || m.franchiseId) === f._id)) {
      pin.mappedFranchises.push({
        franchiseId: { _id: f._id, garageName: f.garageName, franchiseCode: f.franchiseCode, kycStatus: 'verified' },
      });
    }
  }

  let emailNotification = null;
  if (['verified', 'rejected'].includes(f.kycStatus)) {
    const baseUrl = process.env.APP_BASE_URL || `${req.protocol}://${req.get('host')}`;
    emailNotification = await sendFranchiseDecisionEmail({
      to: f.ownerId?.email,
      ownerName: f.ownerId?.name,
      garageName: f.garageName,
      kycStatus: f.kycStatus,
      franchiseCode: f.franchiseCode,
      approvedPincodes: f.approvedPincodes?.length ? f.approvedPincodes : [f.pincode],
      rejectionReason: f.rejectionReason,
      portalUrl: `${baseUrl}/franchise-portal/`,
    });
    f.lastEmailNotification = emailNotification;
  }

  state.auditLogs.unshift({
    _id: `aud-${Date.now()}`,
    actorId: { _id: req.user._id, name: req.user.name, role: req.user.role },
    actorRole: req.user.role,
    action: `FRANCHISE_KYC_${String(f.kycStatus || '').toUpperCase()}`,
    entityType: 'Franchise',
    entityId: f._id,
    details: `${f.garageName} marked as ${f.kycStatus}${emailNotification?.to ? ` — email notification sent to ${emailNotification.to}` : ''}`,
    createdAt: new Date().toISOString(),
  });

  emitRealtimeEvent({ event: 'center:updated', data: f, isPublic: true });
  return ok(
    res,
    f.kycStatus === 'verified'
      ? `Franchise approved and notification email sent to ${f.ownerId?.email || 'partner'}`
      : `Franchise application updated to ${f.kycStatus}`,
    { ...f, emailNotification }
  );
});

// Franchise Suspend / Reactivate / Dismiss (Offline Demo)
offlineHandler.patch('/admin/franchises/:id/status', authorizeRoles('admin'), (req, res) => {
  const action = typeof req.body?.action === 'string' ? req.body.action.trim().toLowerCase() : '';
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 240) : '';
  if (!['suspend', 'reactivate', 'dismiss'].includes(action)) {
    return fail(res, 'Action must be suspend, reactivate, or dismiss', 400);
  }
  if ((action === 'suspend' || action === 'dismiss') && reason.length < 3) {
    return fail(res, 'A brief reason (at least 3 characters) is required for audit compliance', 400);
  }

  const f = state.franchises.find((x) => x._id === req.params.id);
  if (!f) return fail(res, 'Franchise not found', 404);
  if (f.kycStatus === 'dismissed' && action === 'reactivate') {
    return fail(res, 'Permanently dismissed franchises cannot be reactivated', 400);
  }

  const nextFranchiseStatus = action === 'suspend' ? 'suspended' : action === 'dismiss' ? 'dismissed' : 'verified';
  const nextUserStatus = action === 'suspend' ? 'suspended' : action === 'dismiss' ? 'dismissed' : 'active';
  const nextActive = nextUserStatus === 'active';

  f.kycStatus = nextFranchiseStatus;
  f.rejectionReason = nextActive ? '' : reason;
  f.statusUpdatedAt = new Date().toISOString();
  if (f.ownerId && typeof f.ownerId === 'object') {
    f.ownerId.isActive = nextActive;
    f.ownerId.accountStatus = nextUserStatus;
    f.ownerId.statusReason = nextActive ? '' : reason;
  }

  state.auditLogs.unshift({
    _id: `aud-${Date.now()}`,
    actorId: { _id: req.user._id, name: req.user.name, role: req.user.role },
    actorRole: req.user.role,
    action: `FRANCHISE_${action.toUpperCase()}`,
    entityType: 'Franchise',
    entityId: f._id,
    details: `${f.garageName} (${f.ownerId?.name || 'Owner'}) marked as ${nextFranchiseStatus}${reason ? ` — ${reason}` : ''}`,
    createdAt: new Date().toISOString(),
  });

  emitRealtimeEvent({ event: 'center:updated', data: f, isPublic: true });
  return ok(res, `Franchise ${nextFranchiseStatus} successfully`, f);
});

// Pincodes
offlineHandler.get('/admin/pincodes', authorizeRoles('admin', 'service_sup'), (req, res) => ok(res, 'Pincodes fetched', state.pincodes));
offlineHandler.post('/admin/pincodes', authorizeRoles('admin'), (req, res) => {
  const created = { _id: `pin-${Date.now()}`, ...req.body, isActive: true, mappedFranchises: [] };
  state.pincodes.push(created);
  return ok(res, 'Pincode created', created, 201);
});

// Catalog
offlineHandler.post('/admin/catalog', authorizeRoles('admin'), (req, res) => {
  const created = { _id: `srv-${Date.now()}`, isActive: true, ...req.body };
  state.catalog.unshift(created);
  return ok(res, 'Service created', created, 201);
});
offlineHandler.put('/admin/catalog/:id', authorizeRoles('admin'), (req, res) => {
  const item = state.catalog.find((c) => c._id === req.params.id);
  if (!item) return fail(res, 'Service not found', 404);
  Object.assign(item, req.body);
  return ok(res, 'Service updated', item);
});

// Settlements & Ledger
offlineHandler.get('/admin/settlements', authorizeRoles('admin', 'franchise_owner'), (req, res) => {
  if (req.user.role === 'franchise_owner') {
    if (!req.user.franchiseId) {
      return ok(res, 'Franchise settlements fetched', []);
    }
    const scoped = state.settlements.filter((s) => (s.franchiseId?._id || s.franchiseId) === req.user.franchiseId);
    return ok(res, 'Franchise settlements fetched', scoped);
  }
  return ok(res, 'Settlements fetched', state.settlements);
});
offlineHandler.patch('/admin/settlements/:id', authorizeRoles('admin'), (req, res) => {
  const item = state.settlements.find((s) => s._id === req.params.id);
  if (!item) return fail(res, 'Settlement not found', 404);
  Object.assign(item, req.body);
  return ok(res, 'Settlement updated', item);
});

offlineHandler.get('/admin/ledger', authorizeRoles('admin'), (req, res) => {
  const totalCollectedInFic = state.ledgerEntries.filter((e) => e.direction === 'credit').reduce((s, e) => s + (e.grossAmount || 0), 0);
  const inHoldingWindowAmount = state.ledgerEntries.filter((e) => e.settlementStatus === 'holding_window').reduce((s, e) => s + (e.netAmount || 0), 0);
  const readyForDispatchAmount = state.ledgerEntries.filter((e) => e.settlementStatus === 'ready_for_dispatch').reduce((s, e) => s + (e.netAmount || 0), 0);
  const totalDispatchedAmount = state.ledgerEntries.filter((e) => e.direction === 'debit' && e.settlementStatus === 'dispatched').reduce((s, e) => s + (e.netAmount || 0), 0);
  const totalRoyaltyEarned = state.ledgerEntries.filter((e) => e.direction === 'credit').reduce((s, e) => s + (e.royaltyAmount || 0), 0);
  return ok(res, 'Master payment ledger fetched', {
    settlementHoldDays: state.settlementHoldDays,
    kpis: {
      totalCollectedInFic,
      inHoldingWindowAmount,
      readyForDispatchAmount,
      totalDispatchedAmount,
      totalRoyaltyEarned,
      ficNetRetained: totalCollectedInFic - totalDispatchedAmount,
    },
    entries: state.ledgerEntries,
  });
});

offlineHandler.patch('/admin/ledger/:id/dispatch', authorizeRoles('admin'), (req, res) => {
  const entry = state.ledgerEntries.find((e) => e._id === req.params.id);
  if (!entry) return fail(res, 'Ledger entry not found', 404);
  entry.settlementStatus = 'dispatched';
  entry.dispatchedAt = new Date().toISOString();
  entry.gatewayOrBankRef = req.body.bankUtr || `UTR-${Date.now().toString().slice(-8)}`;
  return ok(res, 'Franchise payout dispatched and logged', entry);
});

// Settings
offlineHandler.get('/admin/settings/referral-config', authorizeRoles('admin', 'insurance_sup'), (req, res) => ok(res, 'Referral config fetched', state.techReferralConfig));
offlineHandler.put('/admin/settings/referral-config', authorizeRoles('admin'), (req, res) => {
  state.techReferralConfig = { ...state.techReferralConfig, ...req.body, updatedAt: new Date().toISOString() };
  return ok(res, 'Technician referral rate updated', state.techReferralConfig);
});
offlineHandler.put('/admin/settings/settlement-hold', authorizeRoles('admin'), (req, res) => {
  state.settlementHoldDays = Number(req.body.settlementHoldDays) || 3;
  return ok(res, `Settlement holding window set to ${state.settlementHoldDays} days`, { settlementHoldDays: state.settlementHoldDays });
});

// Referral payouts
offlineHandler.get('/admin/referral-payouts', authorizeRoles('admin', 'insurance_sup'), (req, res) => ok(res, 'Referral payouts fetched', state.referralPayouts));
offlineHandler.patch('/admin/referral-payouts/:id/pay', authorizeRoles('admin'), (req, res) => {
  const p = state.referralPayouts.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Payout not found', 404);
  p.payoutStatus = 'paid';
  p.payoutRef = req.body.payoutRef || `UPI-${Date.now()}`;
  p.paidAt = new Date().toISOString();
  return ok(res, 'Technician referral reward paid', p);
});

// Staff, Customers, Supervisor Work, Audit Logs
offlineHandler.get('/admin/staff', authorizeRoles('admin', 'service_sup', 'franchise_owner'), (req, res) => {
  if (req.user.role === 'franchise_owner' && req.user.franchiseId) {
    const scoped = state.staff.filter(
      (s) => (s.franchiseId?._id || s.franchiseId) === req.user.franchiseId
    );
    return ok(res, 'Franchise staff fetched', scoped);
  }
  return ok(res, 'Staff fetched', state.staff);
});
offlineHandler.post('/admin/staff', authorizeRoles('admin', 'franchise_owner'), (req, res) => {
  const body = req.body || {};
  const allowedRoles = ['service_sup', 'insurance_sup', 'technician'];
  const targetRole = req.user.role === 'franchise_owner' ? 'technician' : String(body.role || '').trim();
  if (!allowedRoles.includes(targetRole)) {
    return fail(res, 'Invalid staff role selected', 400);
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '').slice(-10) : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (name.length < 3 || name.length > 60) {
    return fail(res, 'Full name must be between 3 and 60 characters', 400);
  }
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return fail(res, 'Enter a valid 10-digit Indian mobile number', 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail(res, 'Enter a valid email address', 400);
  }
  const dup = state.staff.find((s) => s.phone === phone || (s.email && s.email.toLowerCase() === email));
  if (dup) {
    return fail(res, 'A staff member with this phone number or email already exists', 409);
  }

  const fObj =
    req.user.role === 'franchise_owner' && req.user.franchiseId
      ? state.franchises.find((f) => f._id === req.user.franchiseId)
      : targetRole === 'technician'
      ? state.franchises.find((f) => f._id === body.franchiseId)
      : null;

  const cleanStr = (v, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const rolePrefix = targetRole === 'technician' ? 'TECH' : targetRole === 'insurance_sup' ? 'INS' : 'SUP';
  const skills = Array.isArray(body.skills)
    ? body.skills.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().slice(0, 60))
    : [];
  const assignedPincodes = Array.isArray(body.assignedPincodes)
    ? body.assignedPincodes.filter((p) => typeof p === 'string' && /^\d{6}$/.test(p.trim())).map((p) => p.trim())
    : typeof body.assignedPincodes === 'string'
    ? body.assignedPincodes
        .split(',')
        .map((p) => p.trim())
        .filter((p) => /^\d{6}$/.test(p))
    : [];
  const expNum = Number(body.experienceYears);
  const experienceYears = Number.isFinite(expNum) && expNum >= 0 && expNum <= 50 ? expNum : 0;
  const emergencyObj = body.emergencyContact && typeof body.emergencyContact === 'object' ? body.emergencyContact : {};

  const created = {
    _id: `stf-${Date.now()}`,
    employeeCode: cleanStr(body.employeeCode, 30) || `FIC-${rolePrefix}-${Math.floor(100 + Math.random() * 900)}`,
    name,
    phone,
    email,
    role: targetRole,
    designation: cleanStr(body.designation, 60),
    dob: cleanStr(body.dob, 20),
    gender: cleanStr(body.gender, 20),
    address: cleanStr(body.address, 200),
    city: cleanStr(body.city, 60),
    state: cleanStr(body.state, 60),
    pincode: cleanStr(body.pincode, 10),
    employmentType: cleanStr(body.employmentType, 30) || 'Full-Time',
    workShift: cleanStr(body.workShift, 40) || 'General (9 AM - 6 PM)',
    joiningDate: cleanStr(body.joiningDate, 20) || new Date().toISOString().split('T')[0],
    experienceYears,
    idProofType: cleanStr(body.idProofType, 30),
    idProofNumber: cleanStr(body.idProofNumber, 40).toUpperCase(),
    drivingLicenseNo: cleanStr(body.drivingLicenseNo, 40).toUpperCase(),
    irdaiLicenseNo: cleanStr(body.irdaiLicenseNo, 40).toUpperCase(),
    reportingManager: cleanStr(body.reportingManager, 60),
    skills,
    payoutUpiId: cleanStr(body.payoutUpiId, 60),
    assignedZone: cleanStr(body.assignedZone, 60),
    assignedPincodes,
    emergencyContact: {
      name: cleanStr(emergencyObj.name || body.emergencyContactName, 60),
      relation: cleanStr(emergencyObj.relation || body.emergencyContactRelation, 40),
      phone: cleanStr(emergencyObj.phone || body.emergencyContactPhone, 15).replace(/\D/g, '').slice(-10),
    },
    franchiseId: fObj ? { _id: fObj._id, garageName: fObj.garageName, franchiseCode: fObj.franchiseCode } : null,
    recruitedBy: req.user.role === 'franchise_owner' ? 'franchise_owner' : 'admin',
    referralCode: `FIC-${targetRole.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
    isActive: body.isActive !== false,
    isOnDuty: true,
    createdAt: new Date().toISOString(),
  };
  state.staff.unshift(created);
  return ok(res, 'Staff account created', created, 201);
});

offlineHandler.patch('/admin/staff/:id', authorizeRoles('admin', 'franchise_owner'), (req, res) => {
  const target = state.staff.find((s) => s._id === req.params.id);
  if (!target) return fail(res, 'Staff member not found', 404);
  const tFrId = target.franchiseId?._id || target.franchiseId;
  if (req.user.role === 'franchise_owner') {
    if (target.role !== 'technician') return fail(res, 'Forbidden: Franchise owners can only edit technician accounts', 403);
    if (req.user.franchiseId && tFrId !== req.user.franchiseId) {
      return fail(res, 'Forbidden: This technician belongs to another franchise', 403);
    }
  }
  const body = req.body || {};
  if (typeof body.name === 'string' && body.name.trim().length >= 2) target.name = body.name.trim().slice(0, 80);
  if (typeof body.phone === 'string') {
    const cleanPhone = body.phone.replace(/\D/g, '').slice(-10);
    if (/^[6-9]\d{9}$/.test(cleanPhone)) target.phone = cleanPhone;
  }
  if (typeof body.designation === 'string') target.designation = body.designation.trim().slice(0, 80);
  if (typeof body.workShift === 'string') target.workShift = body.workShift.trim().slice(0, 60);
  if (typeof body.specialization === 'string') target.specialization = body.specialization.trim().slice(0, 120);
  if (typeof body.payoutUpiId === 'string') target.payoutUpiId = body.payoutUpiId.trim().slice(0, 80);
  if (Array.isArray(body.skills)) target.skills = body.skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 20);
  if (body.experienceYears !== undefined && Number.isFinite(Number(body.experienceYears))) {
    target.experienceYears = Math.max(0, Math.min(50, Number(body.experienceYears)));
  }
  if (typeof body.isOnDuty === 'boolean') target.isOnDuty = body.isOnDuty;
  if (typeof body.availability === 'string') {
    target.isOnDuty = !['off duty', 'offline', 'unavailable'].includes(body.availability.toLowerCase());
    target.availability = body.availability;
  }
  target.updatedAt = new Date().toISOString();
  emitRealtimeEvent({
    event: 'technician:updated',
    data: target,
    userIds: [target._id],
    franchiseIds: tFrId ? [tFrId] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'Staff profile updated', target);
});

// User Governance: Suspend / Reactivate / Dismiss (Offline Demo)
offlineHandler.patch('/admin/users/:id/status', authorizeRoles('admin', 'franchise_owner'), (req, res) => {
  const action = typeof req.body?.action === 'string' ? req.body.action.trim().toLowerCase() : '';
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 240) : '';
  if (!['suspend', 'reactivate', 'dismiss'].includes(action)) {
    return fail(res, 'Action must be suspend, reactivate, or dismiss', 400);
  }
  if ((action === 'suspend' || action === 'dismiss') && reason.length < 3) {
    return fail(res, 'A brief reason (at least 3 characters) is required for audit compliance', 400);
  }

  const targetId = req.params.id;
  if (String(targetId) === String(req.user._id)) {
    return fail(res, 'You cannot suspend or dismiss your own account', 400);
  }

  let target = state.staff.find((s) => s._id === targetId);
  let targetSource = 'staff';
  if (!target) {
    target = state.customers.find((c) => c._id === targetId);
    targetSource = 'customer';
  }
  let linkedFranchise = null;
  if (!target) {
    linkedFranchise = state.franchises.find((f) => (f.ownerId?._id || f.ownerId) === targetId);
    if (linkedFranchise && typeof linkedFranchise.ownerId === 'object') {
      target = linkedFranchise.ownerId;
      targetSource = 'franchise_owner';
    }
  }
  if (!target) return fail(res, 'User not found', 404);
  if (target.accountStatus === 'dismissed' && action === 'reactivate') {
    return fail(res, 'Permanently dismissed accounts cannot be reactivated', 400);
  }

  const targetRole = target.role || (targetSource === 'customer' ? 'customer' : targetSource === 'franchise_owner' ? 'franchise_owner' : 'technician');
  if (targetRole === 'admin') {
    return fail(res, 'Admin accounts cannot be suspended or dismissed via this action', 403);
  }

  if (req.user.role === 'franchise_owner') {
    const targetFranchiseId = target.franchiseId?._id || target.franchiseId;
    if (targetRole !== 'technician') {
      return fail(res, 'Forbidden: Franchise owners can only manage technician accounts', 403);
    }
    if (!req.user.franchiseId || String(targetFranchiseId) !== String(req.user.franchiseId)) {
      return fail(res, 'Forbidden: This technician does not belong to your franchise', 403);
    }
  }

  const nextStatus = action === 'suspend' ? 'suspended' : action === 'dismiss' ? 'dismissed' : 'active';
  const nextActive = nextStatus === 'active';

  target.accountStatus = nextStatus;
  target.isActive = nextActive;
  target.statusReason = nextActive ? '' : reason;
  target.statusUpdatedAt = new Date().toISOString();
  if (!nextActive && target.isOnDuty !== undefined) target.isOnDuty = false;

  if (linkedFranchise) {
    linkedFranchise.kycStatus = nextActive ? 'verified' : nextStatus;
    linkedFranchise.rejectionReason = nextActive ? '' : reason;
    linkedFranchise.statusUpdatedAt = new Date().toISOString();
  }

  state.auditLogs.unshift({
    _id: `aud-${Date.now()}`,
    actorId: { _id: req.user._id, name: req.user.name, role: req.user.role },
    actorRole: req.user.role,
    action: `USER_${action.toUpperCase()}`,
    entityType: 'User',
    entityId: String(target._id || targetId),
    details: `${target.name || 'User'} (${targetRole}) marked as ${nextStatus}${reason ? ` — ${reason}` : ''}`,
    createdAt: new Date().toISOString(),
  });

  return ok(res, `${target.name || 'User'} has been ${nextStatus}`, target);
});
offlineHandler.get('/admin/customers', authorizeRoles('admin'), (req, res) =>
  ok(res, 'Customers fetched', state.customers)
);
offlineHandler.get('/admin/supervisor-work', authorizeRoles('admin'), (req, res) =>
  ok(res, 'Supervisor work fetched', {
    qcBookings: state.bookings,
    escalations: state.reports,
    insuranceLeads: state.insuranceLeads,
  })
);
offlineHandler.get('/admin/audit-logs', authorizeRoles('admin'), (req, res) => ok(res, 'Audit logs fetched', state.auditLogs));

// Reports & Escalations
offlineHandler.get('/reports', (req, res) => ok(res, 'Reports fetched', state.reports));
offlineHandler.post('/reports', (req, res) => {
  const created = {
    _id: `rep-${Date.now()}`,
    reportCode: `ESC-2026-${Math.floor(100 + Math.random() * 900)}`,
    status: 'open',
    submittedBy: { _id: req.user._id, name: req.user.name, role: req.user.role },
    createdAt: new Date().toISOString(),
    ...req.body,
  };
  state.reports.unshift(created);
  return ok(res, 'Report submitted', created, 201);
});
offlineHandler.patch('/reports/:id', (req, res) => {
  const r = state.reports.find((x) => x._id === req.params.id);
  if (!r) return fail(res, 'Report not found', 404);
  Object.assign(r, req.body);
  return ok(res, 'Report updated', r);
});

// Vehicles (My Garage)
offlineHandler.get('/vehicles', (req, res) => {
  const list = state.vehicles.filter((v) => String(v.ownerId) === String(req.user._id));
  return ok(res, 'Vehicles fetched', list);
});
offlineHandler.post('/vehicles', (req, res) => {
  const body = req.body || {};
  const registrationNumber = String(body.registrationNumber || body.regNo || '').trim().toUpperCase();
  const make = String(body.make || body.brand || '').trim();
  const model = String(body.model || '').trim();
  if (!registrationNumber || !model) return fail(res, 'Vehicle registration number and model are required');
  const duplicate = state.vehicles.find(
    (v) => String(v.ownerId) === String(req.user._id) && String(v.registrationNumber || '').toUpperCase() === registrationNumber
  );
  if (duplicate) return fail(res, 'A vehicle with this registration number already exists in your garage', 409);
  const created = {
    _id: `veh-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    ownerId: req.user._id,
    registrationNumber,
    make: make || 'Car',
    model,
    variant: String(body.variant || '').trim(),
    year: Number(body.year) || new Date().getFullYear(),
    fuelType: String(body.fuelType || 'Petrol'),
    transmission: String(body.transmission || 'Manual'),
    color: String(body.color || '').trim(),
    odometerKm: Number(body.odometerKm || 0),
    insuranceExpiry: String(body.insuranceExpiry || '').trim(),
    pucExpiry: String(body.pucExpiry || '').trim(),
    chassisNumber: String(body.chassisNumber || '').trim(),
    engineNumber: String(body.engineNumber || '').trim(),
    isDefault: Boolean(body.isDefault),
    notes: String(body.notes || '').trim(),
    createdAt: new Date().toISOString(),
  };
  state.vehicles.unshift(created);
  emitRealtimeEvent({ event: 'vehicle:updated', data: { action: 'created', vehicle: created }, userIds: [req.user._id] });
  return ok(res, 'Vehicle added to My Garage', created, 201);
});

offlineHandler.patch('/vehicles/:id', (req, res) => {
  const v = state.vehicles.find((x) => x._id === req.params.id && String(x.ownerId) === String(req.user._id));
  if (!v) return fail(res, 'Vehicle not found', 404);
  const body = req.body || {};
  const allowed = ['registrationNumber', 'make', 'model', 'variant', 'fuelType', 'transmission', 'year', 'color', 'odometerKm', 'insuranceExpiry', 'pucExpiry', 'chassisNumber', 'engineNumber', 'isDefault', 'notes'];
  for (const key of allowed) {
    if (body[key] !== undefined) {
      v[key] = key === 'registrationNumber' ? String(body[key]).trim().toUpperCase() : body[key];
    }
  }
  if (body.brand !== undefined && body.make === undefined) v.make = String(body.brand).trim();
  if (body.regNo !== undefined && body.registrationNumber === undefined) v.registrationNumber = String(body.regNo).trim().toUpperCase();
  v.updatedAt = new Date().toISOString();
  emitRealtimeEvent({ event: 'vehicle:updated', data: { action: 'updated', vehicle: v }, userIds: [req.user._id] });
  return ok(res, 'Vehicle updated', v);
});

offlineHandler.delete('/vehicles/:id', (req, res) => {
  const idx = state.vehicles.findIndex((x) => x._id === req.params.id && String(x.ownerId) === String(req.user._id));
  if (idx === -1) return fail(res, 'Vehicle not found', 404);
  state.vehicles.splice(idx, 1);
  emitRealtimeEvent({ event: 'vehicle:updated', data: { action: 'deleted', vehicleId: String(req.params.id) }, userIds: [req.user._id] });
  return ok(res, 'Vehicle deleted', { id: req.params.id });
});

// Bookings & full cross-portal lifecycle
offlineHandler.get('/bookings', authorizeRoles('customer', 'franchise_owner', 'technician', 'service_sup', 'admin'), (req, res) => {
  let list = state.bookings;
  if (req.user.role === 'customer') {
    list = state.bookings.filter(
      (b) => (b.customerId?._id || b.customerId) === req.user._id || b.customerPhone === req.user.phone
    );
  } else if (req.user.role === 'franchise_owner') {
    list = req.user.franchiseId
      ? state.bookings.filter((b) => (b.franchiseId?._id || b.franchiseId) === req.user.franchiseId)
      : [];
  } else if (req.user.role === 'technician') {
    list = state.bookings.filter((b) => (b.assignedTechId?._id || b.assignedTechId) === req.user._id);
  }
  const ids = new Set(list.map((b) => b._id));
  const estimates = state.estimates.filter((e) => ids.has(e.bookingId));
  return ok(res, 'Bookings fetched', { bookings: list, estimates });
});

function resolveOfflineServiceAndPrice(body = {}) {
  const rawSid = String(body.serviceId || '').trim();
  const sidPart = rawSid.includes('_') ? rawSid.split('_').pop() : rawSid;
  const service =
    state.catalog.find((c) => String(c._id) === rawSid || String(c._id) === sidPart) ||
    state.catalog.find((c) => String(c.serviceName || c.name || '').toLowerCase() === String(body.serviceName || '').trim().toLowerCase()) ||
    state.catalog[0];
  const basePrice = Number(service?.basePrice || service?.price || body.price || 1499);
  const doorstepFee = body.serviceMode === 'doorstep' ? Number(service?.doorstepCharge || 0) : 0;
  return { service, computedTotal: Math.max(0, basePrice + doorstepFee) };
}

offlineHandler.post('/bookings/create-payment-order', authorizeRoles('customer'), (req, res) => {
  const body = req.body || {};
  const effectiveIdemKey = String(body.idempotencyKey || req.headers['idempotency-key'] || '').trim().slice(0, 128);
  if (effectiveIdemKey) {
    const existing = state.bookings.find(
      (b) => b.idempotencyKey === effectiveIdemKey && String(b.customerId?._id || b.customerId) === String(req.user._id)
    );
    if (existing) {
      const ord = state.paymentOrders.get(existing._id);
      const adv = Number(existing.advanceAmount || ord?.amount || 0);
      return ok(res, 'Existing payment order returned', {
        booking: existing,
        orderId: ord?.orderId || `ORD_${existing.bookingCode}`,
        razorpayOrderId: '',
        razorpayKeyId: '',
        amountPaise: Math.round(adv * 100),
        totalAmount: existing.totalAmount || existing.price,
        advanceAmount: adv,
        remainingBalance: Math.max(0, (existing.totalAmount || existing.price) - adv),
      });
    }
  }

  const { service, computedTotal } = resolveOfflineServiceAndPrice(body);
  const franchise =
    state.franchises.find((f) => f._id === body.franchiseId && f.kycStatus === 'verified') ||
    state.franchises.find((f) => f.kycStatus === 'verified' && (f.pincode === body.servicePincode || (f.approvedPincodes || []).includes(body.servicePincode))) ||
    state.franchises.find((f) => f.kycStatus === 'verified') ||
    state.franchises[0];
  const vehicle = state.vehicles.find((v) => v._id === body.vehicleId && String(v.ownerId) === String(req.user._id));
  if (!franchise) return fail(res, 'No active service center available', 404);

  const scheduledDate = String(body.scheduledDate || new Date().toISOString().slice(0, 10)).trim();
  const timeSlot = String(body.timeSlot || body.scheduledSlot || OFFLINE_DEFAULT_SLOTS[0]).trim();

  const slotConflict = state.bookings.find(
    (b) =>
      String(b.franchiseId?._id || b.franchiseId) === String(franchise._id) &&
      String(b.scheduledDate) === scheduledDate &&
      String(b.timeSlot || b.scheduledSlot) === timeSlot &&
      !['cancelled', 'awaiting_payment'].includes(b.status)
  );
  if (slotConflict) {
    return fail(res, 'Selected time slot is already booked. Please choose another slot.', 409);
  }

  const advanceAmount = Math.max(100, Math.round(computedTotal * 0.25));
  const remainingBalance = Math.max(0, computedTotal - advanceAmount);
  const bookingCode = `BK-2026-${String(1045 + state.bookings.length)}`;
  const orderId = `ORD_${bookingCode}_${Date.now()}`;

  const booking = {
    _id: `bk-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    bookingCode,
    customerId: { _id: req.user._id, name: req.user.name, phone: req.user.phone, email: req.user.email },
    customerName: req.user.name,
    customerPhone: req.user.phone,
    vehicleId: vehicle?._id || body.vehicleId || null,
    vehicleSnapshot: vehicle
      ? { registrationNumber: vehicle.registrationNumber, make: vehicle.make, model: vehicle.model, fuelType: vehicle.fuelType }
      : {
          registrationNumber: String(body.vehicleRegNo || 'CAR').toUpperCase(),
          make: String(body.vehicleBrand || '').trim(),
          model: String(body.vehicleModel || 'Vehicle').trim(),
          fuelType: String(body.fuelType || 'Petrol'),
        },
    vehicleRegNo: vehicle ? vehicle.registrationNumber : String(body.vehicleRegNo || 'CAR').toUpperCase(),
    vehicleModel: vehicle ? `${vehicle.make} ${vehicle.model}`.trim() : String(body.vehicleModel || 'Vehicle').trim(),
    servicePackage: { serviceId: service?._id, serviceName: body.serviceName || service?.serviceName || service?.name || 'Car Service', categoryName: service?.categoryName || service?.category || 'Periodic Maintenance' },
    serviceName: body.serviceName || service?.serviceName || service?.name || 'Car Service',
    services: Array.isArray(body.services) ? body.services : [],
    serviceImage: body.serviceImage || service?.image || '',
    serviceMode: body.serviceMode === 'doorstep' ? 'doorstep' : 'shop_visit',
    servicePincode: String(body.servicePincode || franchise.pincode || ''),
    serviceAddress: String(body.serviceAddress || franchise.address || '').trim(),
    scheduledDate,
    scheduledSlot: timeSlot,
    timeSlot,
    slaDeadline: new Date(Date.now() + 3600000 * 6).toISOString(),
    status: 'awaiting_payment',
    slaStatus: 'on_track',
    price: computedTotal,
    totalAmount: computedTotal,
    advanceAmount,
    balanceAmount: remainingBalance,
    advancePaid: 0,
    advancePaidFlag: false,
    balanceDue: remainingBalance,
    balancePaid: false,
    paymentMethod: String(body.paymentMethod || 'UPI'),
    paymentStatus: 'UNPAID',
    franchiseId: {
      _id: franchise._id,
      garageName: franchise.garageName,
      franchiseCode: franchise.franchiseCode,
      pincode: franchise.pincode,
      address: franchise.address,
      phone: franchise.phone,
    },
    assignedTechId: null,
    idempotencyKey: effectiveIdemKey,
    notes: String(body.notes || '').trim(),
    qcPhotos: { before: [], after: [] },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  state.bookings.unshift(booking);
  state.paymentOrders.set(booking._id, { orderId, amount: advanceAmount, paymentStatus: 'pending' });

  return ok(res, 'Payment order created. Complete advance payment to confirm booking.', {
    booking,
    orderId,
    razorpayOrderId: '',
    razorpayKeyId: '',
    amountPaise: Math.round(advanceAmount * 100),
    totalAmount: computedTotal,
    advanceAmount,
    remainingBalance,
  }, 201);
});

offlineHandler.post('/bookings/:id/verify-advance-payment', authorizeRoles('customer'), (req, res) => {
  const { orderId, transactionId, paidAmount } = req.body || {};
  const booking = state.bookings.find(
    (b) => (b._id === req.params.id || b.bookingCode === req.params.id) && String(b.customerId?._id || b.customerId) === String(req.user._id)
  );
  if (!booking) return fail(res, 'Booking not found', 404);
  if (booking.status === 'booked' || booking.advancePaidFlag) {
    return ok(res, 'Booking already confirmed', {
      booking,
      transactionId: booking.advanceTxnId,
      advancePaid: booking.advancePaid,
      remainingBalance: booking.balanceDue,
    });
  }
  const order = state.paymentOrders.get(booking._id);
  if (!order || (orderId && order.orderId !== orderId)) {
    return fail(res, 'Invalid payment order reference', 400);
  }
  if (paidAmount !== undefined && Number(paidAmount) < Number(order.amount)) {
    return fail(res, 'Paid amount does not match required advance payment', 400);
  }
  const txnId = String(transactionId || `TXN-${Date.now().toString(36).toUpperCase()}`);
  order.paymentStatus = 'paid';
  order.providerRef = txnId;
  booking.status = 'booked';
  booking.advancePaid = Number(order.amount);
  booking.advancePaidFlag = true;
  booking.advanceTxnId = txnId;
  booking.balanceDue = Math.max(0, Number(booking.totalAmount || booking.price || 0) - Number(order.amount));
  booking.paymentStatus = 'PARTIAL';
  booking.updatedAt = new Date().toISOString();

  emitRealtimeEvent({
    event: 'booking:created',
    data: booking,
    userIds: [req.user._id],
    franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });
  emitRealtimeEvent({
    event: 'payment:completed',
    data: { bookingId: booking._id, bookingCode: booking.bookingCode, paymentStatus: 'PARTIAL', advancePaid: booking.advancePaid, balanceDue: booking.balanceDue, amount: booking.advancePaid, kind: 'advance' },
    userIds: [req.user._id],
    franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });
  emitRealtimeEvent({
    event: 'payment:updated',
    data: { bookingId: booking._id, bookingCode: booking.bookingCode, paymentStatus: 'PARTIAL', advancePaid: booking.advancePaid, balanceDue: booking.balanceDue },
    userIds: [req.user._id],
    franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });
  pushOfflineNotification({
    targetRole: 'franchise_owner',
    title: `New Confirmed Booking (${booking.bookingCode})`,
    body: `${booking.serviceName || 'Car Service'} on ${booking.scheduledDate} (${booking.timeSlot}). Advance ₹${booking.advancePaid} verified.`,
    category: 'service',
    priority: 'high',
    actionPath: '/bookings',
  });
  pushOfflineCustomerNotification({
    userId: req.user._id,
    title: `Booking ${booking.bookingCode} Confirmed`,
    body: `Advance of ₹${booking.advancePaid} verified. Scheduled for ${booking.scheduledDate} (${booking.timeSlot}).`,
    category: 'service',
    priority: 'high',
    actionPath: '/my-bookings',
  });

  return ok(res, 'Advance payment verified and booking confirmed', {
    booking,
    transactionId: txnId,
    advancePaid: booking.advancePaid,
    remainingBalance: booking.balanceDue,
  });
});

offlineHandler.post('/bookings/:id/pay-remaining', authorizeRoles('customer'), (req, res) => {
  const { transactionId, paidAmount } = req.body || {};
  const booking = state.bookings.find(
    (b) => (b._id === req.params.id || b.bookingCode === req.params.id) && String(b.customerId?._id || b.customerId) === String(req.user._id)
  );
  if (!booking) return fail(res, 'Booking not found', 404);
  if (booking.paymentStatus === 'PAID' || booking.balancePaid) {
    return ok(res, 'Balance already paid', { booking, remainingBalance: 0, paymentStatus: 'paid' });
  }
  const total = Number(booking.totalAmount || booking.price || 0);
  const remaining = Math.max(0, total - Number(booking.advancePaid || 0));
  if (paidAmount !== undefined && Number(paidAmount) < remaining) {
    return fail(res, 'Paid amount does not match remaining balance', 400);
  }
  booking.advancePaid = total;
  booking.balanceDue = 0;
  booking.balancePaid = true;
  booking.balanceTxnId = String(transactionId || `TXN-BAL-${Date.now().toString(36).toUpperCase()}`);
  booking.paymentStatus = 'PAID';
  booking.updatedAt = new Date().toISOString();

  emitRealtimeEvent({
    event: 'payment:updated',
    data: { bookingId: booking._id, bookingCode: booking.bookingCode, paymentStatus: 'PAID', balanceDue: 0 },
    userIds: [req.user._id],
    franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });
  emitRealtimeEvent({
    event: 'booking:updated',
    data: booking,
    userIds: [req.user._id],
    franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });

  return ok(res, 'Final balance payment verified', {
    booking,
    remainingBalance: 0,
    paymentStatus: 'paid',
  });
});

offlineHandler.post('/bookings', authorizeRoles('customer'), (req, res) => {
  const body = req.body || {};
  const effectiveIdemKey = String(body.idempotencyKey || req.headers['idempotency-key'] || '').trim().slice(0, 128);
  if (effectiveIdemKey) {
    const existing = state.bookings.find(
      (b) => b.idempotencyKey === effectiveIdemKey && String(b.customerId?._id || b.customerId) === String(req.user._id)
    );
    if (existing) return ok(res, 'Booking already exists', existing);
  }
  const { service, computedTotal } = resolveOfflineServiceAndPrice(body);
  const franchise =
    state.franchises.find((f) => f._id === body.franchiseId && f.kycStatus === 'verified') ||
    state.franchises.find((f) => f.kycStatus === 'verified' && (f.pincode === body.servicePincode || (f.approvedPincodes || []).includes(body.servicePincode))) ||
    state.franchises.find((f) => f.kycStatus === 'verified') ||
    state.franchises[0];
  const vehicle = state.vehicles.find((v) => v._id === body.vehicleId);
  const timeSlot = String(body.timeSlot || body.scheduledSlot || OFFLINE_DEFAULT_SLOTS[0]);

  const created = {
    _id: `bk-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    bookingCode: `BK-2026-${String(1045 + state.bookings.length)}`,
    customerId: { _id: req.user._id, name: req.user.name, phone: req.user.phone, email: req.user.email },
    customerName: req.user.name,
    customerPhone: req.user.phone,
    vehicleId: vehicle?._id || body.vehicleId || null,
    vehicleSnapshot: vehicle
      ? { registrationNumber: vehicle.registrationNumber, make: vehicle.make, model: vehicle.model, fuelType: vehicle.fuelType }
      : {
          registrationNumber: String(body.vehicleRegNo || 'NEW-CAR').toUpperCase(),
          make: String(body.vehicleBrand || '').trim(),
          model: String(body.vehicleModel || 'Standard Vehicle').trim(),
          fuelType: String(body.fuelType || 'Petrol'),
        },
    vehicleRegNo: vehicle ? vehicle.registrationNumber : String(body.vehicleRegNo || 'NEW-CAR').toUpperCase(),
    vehicleModel: vehicle ? `${vehicle.make} ${vehicle.model}`.trim() : String(body.vehicleModel || 'Standard Vehicle').trim(),
    servicePackage: { serviceName: body.serviceName || service?.name || 'Periodic Maintenance', category: service?.category || 'Periodic Maintenance' },
    serviceName: body.serviceName || service?.name || 'Periodic Maintenance',
    serviceMode: body.serviceMode === 'doorstep' ? 'doorstep' : 'shop_visit',
    servicePincode: String(body.servicePincode || franchise?.pincode || '560038'),
    serviceAddress: String(body.serviceAddress || franchise?.address || '').trim(),
    scheduledDate: String(body.scheduledDate || new Date().toISOString().slice(0, 10)),
    scheduledSlot: timeSlot,
    timeSlot,
    slaDeadline: new Date(Date.now() + 3600000 * 6).toISOString(),
    status: 'awaiting_payment',
    slaStatus: 'on_track',
    price: computedTotal,
    totalAmount: computedTotal,
    advancePaid: 0,
    balanceDue: computedTotal,
    paymentStatus: 'UNPAID',
    franchiseId: franchise
      ? { _id: franchise._id, garageName: franchise.garageName, franchiseCode: franchise.franchiseCode, pincode: franchise.pincode, address: franchise.address }
      : null,
    assignedTechId: null,
    idempotencyKey: effectiveIdemKey,
    notes: String(body.notes || '').trim(),
    qcPhotos: { before: [], after: [] },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.bookings.unshift(created);
  return ok(res, 'Booking created and locked to selected franchise', created, 201);
});

offlineHandler.patch('/bookings/:id/cancel', authorizeRoles('customer'), (req, res) => {
  const b = state.bookings.find(
    (x) => (x._id === req.params.id || x.bookingCode === req.params.id) && String(x.customerId?._id || x.customerId) === String(req.user._id)
  );
  if (!b) return fail(res, 'Booking not found', 404);
  if (['completed', 'delivered', 'cancelled'].includes(b.status)) {
    return fail(res, 'This booking can no longer be cancelled', 400);
  }
  b.status = 'cancelled';
  b.cancellationReason = String(req.body?.reason || req.body?.cancellationReason || 'Cancelled by customer').trim();
  b.cancelledBy = 'Customer';
  b.cancelledAt = new Date().toISOString();
  b.updatedAt = new Date().toISOString();
  const cancelUserIds = [b.customerId?._id || b.customerId, b.assignedTechId?._id || b.assignedTechId].filter(Boolean);
  const cancelFrIds = b.franchiseId?._id ? [b.franchiseId._id] : [];
  emitRealtimeEvent({
    event: 'booking:updated',
    data: b,
    userIds: cancelUserIds,
    franchiseIds: cancelFrIds,
    roles: ['admin', 'service_sup'],
  });
  emitRealtimeEvent({
    event: 'job:cancelled',
    data: b,
    userIds: cancelUserIds,
    franchiseIds: cancelFrIds,
    roles: ['admin', 'service_sup'],
  });
  if (b.assignedTechId?._id || b.assignedTechId) {
    pushOfflineNotification({
      userId: b.assignedTechId?._id || b.assignedTechId,
      targetRole: 'technician',
      title: `Job Cancelled (${b.bookingCode})`,
      body: `Booking ${b.bookingCode} has been cancelled by the customer.`,
      category: 'alert',
    });
  }
  return ok(res, 'Booking cancelled', b);
});

offlineHandler.patch('/bookings/:id/reschedule', authorizeRoles('customer'), (req, res) => {
  const b = state.bookings.find(
    (x) => (x._id === req.params.id || x.bookingCode === req.params.id) && String(x.customerId?._id || x.customerId) === String(req.user._id)
  );
  if (!b) return fail(res, 'Booking not found', 404);
  if (['completed', 'delivered', 'cancelled'].includes(b.status)) {
    return fail(res, 'This booking can no longer be rescheduled', 400);
  }
  const scheduledDate = String(req.body?.scheduledDate || req.body?.date || '').trim();
  const timeSlot = String(req.body?.timeSlot || req.body?.slot || '').trim();
  if (!scheduledDate || !timeSlot) {
    return fail(res, 'New date and time slot are required', 400);
  }
  const conflict = state.bookings.find(
    (x) =>
      x._id !== b._id &&
      String(x.franchiseId?._id || x.franchiseId) === String(b.franchiseId?._id || b.franchiseId) &&
      String(x.scheduledDate) === scheduledDate &&
      String(x.timeSlot || x.scheduledSlot) === timeSlot &&
      !['cancelled', 'awaiting_payment'].includes(x.status)
  );
  if (conflict) {
    return fail(res, 'Selected time slot is already booked. Please choose another slot.', 409);
  }
  b.scheduledDate = scheduledDate;
  b.timeSlot = timeSlot;
  b.scheduledSlot = timeSlot;
  b.updatedAt = new Date().toISOString();
  emitRealtimeEvent({
    event: 'booking:updated',
    data: b,
    userIds: [b.customerId?._id || b.customerId, b.assignedTechId?._id || b.assignedTechId].filter(Boolean),
    franchiseIds: b.franchiseId?._id ? [b.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'Booking rescheduled successfully', b);
});

offlineHandler.delete('/bookings/:id', authorizeRoles('customer'), (req, res) => {
  const idx = state.bookings.findIndex(
    (x) => (x._id === req.params.id || x.bookingCode === req.params.id) && String(x.customerId?._id || x.customerId) === String(req.user._id)
  );
  if (idx === -1) return fail(res, 'Booking not found', 404);
  const [removed] = state.bookings.splice(idx, 1);
  emitRealtimeEvent({
    event: 'booking:updated',
    data: { action: 'deleted', bookingId: removed._id },
    userIds: [req.user._id],
    franchiseIds: removed.franchiseId?._id ? [removed.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'Booking deleted', { id: req.params.id });
});

offlineHandler.patch('/bookings/:id', authorizeRoles('customer'), (req, res) => {
  const b = state.bookings.find(
    (x) => (x._id === req.params.id || x.bookingCode === req.params.id) && String(x.customerId?._id || x.customerId) === String(req.user._id)
  );
  if (!b) return fail(res, 'Booking not found', 404);
  const protectedPaymentFields = ['advancePaid', 'paidAmount', 'balanceDue', 'remainingAmount', 'paymentStatus', 'transactionId', 'finalPaidAt'];
  if (protectedPaymentFields.some((field) => req.body?.[field] !== undefined)) {
    return fail(res, 'Payment fields can only be updated through verified payment endpoints', 403);
  }
  if (req.body?.paymentMethod && ['UPI', 'Card', 'Net Banking', 'Cash'].includes(req.body.paymentMethod)) {
    b.paymentMethod = req.body.paymentMethod;
  }
  if (typeof req.body?.serviceAddress === 'string') {
    b.serviceAddress = req.body.serviceAddress.trim().slice(0, 300);
  }
  b.updatedAt = new Date().toISOString();
  return ok(res, 'Booking updated', b);
});

offlineHandler.patch('/bookings/:id/franchise-accept', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id || x.bookingCode === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  const bookingFrId = b.franchiseId?._id || b.franchiseId;
  if (req.user.role === 'franchise_owner' && req.user.franchiseId && bookingFrId !== req.user.franchiseId) {
    return fail(res, 'Forbidden: Booking belongs to another franchise', 403);
  }
  if (['cancelled', 'completed', 'delivered'].includes(b.status)) {
    return fail(res, `Cannot accept a ${b.status} booking`, 409);
  }
  if (b.status === 'confirmed') return ok(res, 'Booking already confirmed', b);
  b.status = 'confirmed';
  b.acceptedAt = new Date().toISOString();
  b.updatedAt = new Date().toISOString();
  const custId = b.customerId?._id || b.customerId;
  const frIds = bookingFrId ? [bookingFrId] : [];
  emitRealtimeEvent({ event: 'booking:accepted', data: b, userIds: [custId, req.user._id].filter(Boolean), franchiseIds: frIds, roles: ['admin', 'service_sup'] });
  emitRealtimeEvent({ event: 'booking:updated', data: b, userIds: [custId, req.user._id].filter(Boolean), franchiseIds: frIds, roles: ['admin', 'service_sup'] });
  pushOfflineCustomerNotification({
    userId: custId,
    title: `Booking Confirmed (${b.bookingCode})`,
    body: `${b.franchiseId?.garageName || 'Your service center'} accepted your ${b.serviceName || 'car service'} booking.`,
    category: 'service',
  });
  return ok(res, 'Booking accepted by franchise', b);
});

offlineHandler.patch('/bookings/:id/reject', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const reason = String(req.body?.reason || req.body?.rejectReason || '').trim();
  if (reason.length < 3) return fail(res, 'Rejection reason is required (min 3 characters)', 400);
  const b = state.bookings.find((x) => x._id === req.params.id || x.bookingCode === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  const bookingFrId = b.franchiseId?._id || b.franchiseId;
  if (req.user.role === 'franchise_owner' && req.user.franchiseId && bookingFrId !== req.user.franchiseId) {
    return fail(res, 'Forbidden: Booking belongs to another franchise', 403);
  }
  if (['completed', 'delivered', 'cancelled'].includes(b.status)) {
    return fail(res, `Cannot reject a ${b.status} booking`, 409);
  }
  b.status = 'cancelled';
  b.cancelledBy = req.user.role;
  b.cancellationReason = reason;
  b.cancelledAt = new Date().toISOString();
  b.updatedAt = new Date().toISOString();
  const custId = b.customerId?._id || b.customerId;
  const frIds = bookingFrId ? [bookingFrId] : [];
  emitRealtimeEvent({ event: 'booking:rejected', data: { booking: b, reason }, userIds: [custId, req.user._id].filter(Boolean), franchiseIds: frIds, roles: ['admin', 'service_sup'] });
  emitRealtimeEvent({ event: 'booking:updated', data: b, userIds: [custId, req.user._id].filter(Boolean), franchiseIds: frIds, roles: ['admin', 'service_sup'] });
  pushOfflineCustomerNotification({
    userId: custId,
    title: `Booking Declined (${b.bookingCode})`,
    body: `${b.franchiseId?.garageName || 'Service center'} declined your booking. Reason: ${reason}`,
    category: 'service',
  });
  return ok(res, 'Booking rejected', b);
});

offlineHandler.patch('/bookings/:id/assign', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  if (req.user.role === 'franchise_owner' && req.user.franchiseId && (b.franchiseId?._id || b.franchiseId) !== req.user.franchiseId) {
    return fail(res, 'Forbidden: Booking belongs to another franchise', 403);
  }
  if (['completed', 'delivered', 'cancelled'].includes(b.status)) {
    return fail(res, 'Cannot reassign a completed, delivered, or cancelled booking', 409);
  }
  const requestedTechId = req.body?.technicianId;
  if (!requestedTechId) return fail(res, 'technicianId is required', 400);
  const tech = state.staff.find((s) => s._id === requestedTechId && s.role === 'technician');
  if (!tech) return fail(res, 'Selected technician account not found', 404);
  if (tech.isActive === false || tech.accountStatus === 'suspended' || tech.accountStatus === 'dismissed') {
    return fail(res, 'Cannot assign job to an inactive or suspended technician', 400);
  }
  const techFrId = tech.franchiseId?._id || tech.franchiseId;
  const bookingFrId = b.franchiseId?._id || b.franchiseId;
  if (req.user.role === 'franchise_owner' && techFrId && bookingFrId && techFrId !== bookingFrId) {
    return fail(res, 'Technician belongs to a different franchise', 403);
  }

  const previousTechId = b.assignedTechId?._id || b.assignedTechId || null;
  const isReassignment = Boolean(previousTechId && String(previousTechId) !== String(tech._id));

  b.assignedTechId = { _id: tech._id, name: tech.name, phone: tech.phone || '', employeeCode: tech.employeeCode || '' };
  b.status = 'assigned';
  b.acceptedAt = null;
  b.updatedAt = new Date().toISOString();

  const recipients = [b.customerId?._id || b.customerId, tech._id, ...(isReassignment ? [previousTechId] : [])].filter(Boolean);
  const franchiseIds = bookingFrId ? [bookingFrId] : [];
  emitRealtimeEvent({
    event: 'booking:updated',
    data: b,
    userIds: recipients,
    franchiseIds,
    roles: ['admin', 'service_sup'],
  });
  emitRealtimeEvent({
    event: isReassignment ? 'job:reassigned' : 'job:assigned',
    data: {
      booking: b,
      bookingId: String(b._id),
      previousTechId: previousTechId ? String(previousTechId) : null,
      newTechId: String(tech._id),
    },
    userIds: recipients,
    franchiseIds,
    roles: ['admin', 'service_sup'],
  });
  pushOfflineNotification({
    userId: tech._id,
    targetRole: 'technician',
    title: `${isReassignment ? 'Reassigned Job' : 'New Job Assigned'} (${b.bookingCode})`,
    body: `${b.serviceName || 'Car Service'} scheduled for ${b.scheduledDate || 'today'}.`,
    category: 'service',
    actionPath: `/jobs/${b.bookingCode || b._id}`,
  });
  if (isReassignment && previousTechId) {
    pushOfflineNotification({
      userId: previousTechId,
      targetRole: 'technician',
      title: `Job Reassigned (${b.bookingCode})`,
      body: `Booking ${b.bookingCode} has been reassigned to another technician.`,
      category: 'service',
    });
  }
  pushOfflineCustomerNotification({
    userId: b.customerId?._id || b.customerId,
    title: `Technician Assigned (${b.bookingCode})`,
    body: `${tech.name} has been assigned to your ${b.serviceName || 'service'} booking.`,
    category: 'service',
  });
  return ok(res, isReassignment ? `Technician reassigned to ${tech.name}` : `Technician ${tech.name} assigned`, b);
});

offlineHandler.patch('/bookings/:id/accept', authorizeRoles('technician'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  const assignedId = b.assignedTechId?._id || b.assignedTechId;
  if (!assignedId || String(assignedId) !== String(req.user._id)) {
    return fail(res, 'Forbidden: Booking is not assigned to you', 403);
  }
  if (['cancelled', 'completed', 'delivered'].includes(b.status)) {
    return fail(res, `Cannot accept a ${b.status} booking`, 409);
  }
  if (b.status === 'accepted' || b.status === 'in_progress') {
    return ok(res, 'Job already accepted', b);
  }
  b.status = 'accepted';
  b.acceptedAt = new Date().toISOString();
  b.updatedAt = b.acceptedAt;
  const userIds = [b.customerId?._id || b.customerId, req.user._id].filter(Boolean);
  const franchiseIds = (b.franchiseId?._id || b.franchiseId) ? [b.franchiseId?._id || b.franchiseId] : [];
  emitRealtimeEvent({ event: 'booking:updated', data: b, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  emitRealtimeEvent({ event: 'job:accepted', data: b, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  pushOfflineCustomerNotification({
    userId: b.customerId?._id || b.customerId,
    title: `Job Accepted (${b.bookingCode})`,
    body: `${req.user.name || 'Your technician'} accepted your service booking.`,
    category: 'service',
  });
  return ok(res, 'Job accepted', b);
});

offlineHandler.patch('/bookings/:id/start', authorizeRoles('technician'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  const assignedId = b.assignedTechId?._id || b.assignedTechId;
  if (!assignedId || String(assignedId) !== String(req.user._id)) {
    return fail(res, 'Forbidden: Booking is not assigned to you', 403);
  }
  if (['cancelled', 'completed', 'delivered'].includes(b.status)) {
    return fail(res, `Cannot start a ${b.status} booking`, 409);
  }
  const safeBefore = req.body?.beforePhotoUrl ? sanitizeCompletionPhoto(req.body.beforePhotoUrl) : '';
  if (safeBefore) b.beforePhotoUrl = safeBefore;
  if (!b.acceptedAt) b.acceptedAt = new Date().toISOString();
  b.status = 'in_progress';
  if (!b.startedAt) b.startedAt = new Date().toISOString();
  b.updatedAt = new Date().toISOString();
  const userIds = [b.customerId?._id || b.customerId, req.user._id].filter(Boolean);
  const franchiseIds = (b.franchiseId?._id || b.franchiseId) ? [b.franchiseId?._id || b.franchiseId] : [];
  emitRealtimeEvent({ event: 'booking:updated', data: b, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  emitRealtimeEvent({ event: 'job:started', data: b, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  return ok(res, 'Service job started', b);
});

offlineHandler.patch('/bookings/:id/complete', authorizeRoles('technician'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  const assignedId = b.assignedTechId?._id || b.assignedTechId;
  if (!assignedId || String(assignedId) !== String(req.user._id)) {
    return fail(res, 'Forbidden: Booking is not assigned to you', 403);
  }
  if (b.status === 'cancelled') return fail(res, 'Cannot complete a cancelled booking', 409);
  if (['completed', 'delivered'].includes(b.status) && b.completedAt) {
    return fail(res, 'This job has already been marked as completed', 409);
  }

  const body = req.body || {};
  const photos = sanitizeCompletionPhotos(body.completionPhotos || body.photos || body.afterPhotos || body.afterPhotoUrl || body.photoUrl);
  const loc = sanitizeCompletionLocation(body.completionLocation || body.location || { latitude: body.latitude, longitude: body.longitude, address: body.address });
  const notes = String(body.completionNotes || body.qcNotes || body.notes || '').trim().slice(0, 600);
  if (photos.length > 0) {
    b.completionPhotos = photos;
    b.afterPhotoUrl = photos[0];
  }
  if (loc.latitude !== null && loc.longitude !== null) {
    b.completionLocation = {
      latitude: loc.latitude,
      longitude: loc.longitude,
      address: loc.address,
      capturedAt: loc.capturedAt ? loc.capturedAt.toISOString() : new Date().toISOString(),
    };
  }
  if (notes) {
    b.completionNotes = notes;
    b.qcNotes = notes;
  }
  if (body.qcChecklist) b.qcChecklist = body.qcChecklist;
  const now = new Date().toISOString();
  b.status = 'completed';
  b.completedAt = now;
  if (!b.startedAt) b.startedAt = now;
  if (!b.acceptedAt) b.acceptedAt = now;
  b.updatedAt = now;
  if (!b.techPayoutAmount || b.techPayoutAmount <= 0) {
    b.techPayoutAmount = Math.max(0, Math.round(Number(b.totalAmount || b.price || 0) * 0.25));
    b.techPayoutStatus = b.techPayoutStatus || 'pending';
  }

  const userIds = [b.customerId?._id || b.customerId, req.user._id].filter(Boolean);
  const franchiseIds = (b.franchiseId?._id || b.franchiseId) ? [b.franchiseId?._id || b.franchiseId] : [];
  emitRealtimeEvent({ event: 'booking:updated', data: b, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  emitRealtimeEvent({ event: 'job:completed', data: b, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  emitRealtimeEvent({
    event: 'payout:updated',
    data: {
      bookingId: String(b._id),
      bookingCode: b.bookingCode,
      techPayoutAmount: b.techPayoutAmount,
      techPayoutStatus: b.techPayoutStatus,
    },
    userIds: [req.user._id],
    franchiseIds,
    roles: ['admin'],
  });
  pushOfflineCustomerNotification({
    userId: b.customerId?._id || b.customerId,
    title: `Service Completed (${b.bookingCode})`,
    body: `${req.user.name || 'Technician'} has completed your vehicle service.`,
    category: 'service',
  });
  return ok(res, 'Job completed and synced', b);
});

offlineHandler.post('/bookings/:id/estimates', authorizeRoles('technician'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  const assignedId = b.assignedTechId?._id || b.assignedTechId;
  if (!assignedId || String(assignedId) !== String(req.user._id)) {
    return fail(res, 'Forbidden: Booking is not assigned to you', 403);
  }
  const { items: rawItems, lineItems, description, amount, reason } = req.body || {};
  let items = [];
  if (Array.isArray(rawItems) && rawItems.length > 0) {
    items = rawItems.map((it) => ({
      name: String(it.name || it.label || 'Additional Part / Service').trim(),
      price: Math.max(0, Number(it.price ?? it.amount ?? 0)),
      qty: Math.max(1, Number(it.qty || 1)),
    }));
  } else if (Array.isArray(lineItems) && lineItems.length > 0) {
    items = lineItems.map((it) => ({
      name: String(it.label || it.name || 'Additional Part / Service').trim(),
      price: Math.max(0, Number(it.amount ?? it.price ?? 0)),
      qty: 1,
    }));
  } else if (description && Number(amount) > 0) {
    items = [{
      name: `${String(description).trim()}${reason ? ` (${String(reason).trim()})` : ''}`,
      price: Math.max(0, Number(amount)),
      qty: 1,
    }];
  }
  if (items.length === 0) return fail(res, 'At least one extra-work item is required');
  const totalAmount = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const created = {
    _id: `est-${Date.now()}`,
    bookingId: b._id,
    technicianId: req.user._id,
    technicianName: req.user.name,
    items,
    lineItems: items.map((i) => ({ label: i.name, amount: i.price * i.qty })),
    totalAmount,
    notes: String(req.body?.notes || reason || '').trim(),
    status: 'pending',
    customerDecision: 'pending',
    createdAt: new Date().toISOString(),
  };
  state.estimates.unshift(created);
  emitRealtimeEvent({
    event: 'estimate:created',
    data: created,
    userIds: [b.customerId?._id || b.customerId].filter(Boolean),
    franchiseIds: (b.franchiseId?._id || b.franchiseId) ? [b.franchiseId?._id || b.franchiseId] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'Extra-work estimate sent to customer for approval', created, 201);
});

offlineHandler.patch('/bookings/:id/estimates/:estId/decision', authorizeRoles('customer'), (req, res) => {
  const est = state.estimates.find((e) => e._id === req.params.estId && e.bookingId === req.params.id);
  if (!est) return fail(res, 'Estimate not found', 404);
  const rawDecision = String(req.body?.customerDecision || req.body?.decision || '').trim().toLowerCase();
  if (!['approved', 'rejected'].includes(rawDecision)) {
    return fail(res, 'Decision must be approved or rejected', 400);
  }
  est.status = rawDecision;
  est.customerDecision = rawDecision;
  est.decidedAt = new Date().toISOString();
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (rawDecision === 'approved' && b) {
    b.totalAmount = Number(b.totalAmount || b.price || 0) + Number(est.totalAmount || 0);
    b.balanceDue = Math.max(0, Number(b.totalAmount) - Number(b.advancePaid || 0));
    b.updatedAt = new Date().toISOString();
  }
  emitRealtimeEvent({
    event: 'estimate:updated',
    data: est,
    userIds: [req.user._id, b?.assignedTechId?._id || b?.assignedTechId].filter(Boolean),
    franchiseIds: b?.franchiseId?._id ? [b.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, `Estimate ${rawDecision}`, est);
});

offlineHandler.patch('/bookings/:id/submit-qc', authorizeRoles('technician'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  const assignedId = b.assignedTechId?._id || b.assignedTechId;
  if (!assignedId || String(assignedId) !== String(req.user._id)) {
    return fail(res, 'Forbidden: Booking is not assigned to you', 403);
  }
  if (b.status === 'cancelled') return fail(res, 'Cannot submit QC for a cancelled booking', 409);
  const body = req.body || {};
  b.status = 'completed';
  b.qcNotes = String(body.notes || body.qcNotes || 'All checklist items verified.').trim();
  b.completionNotes = b.qcNotes;
  const photos = sanitizeCompletionPhotos(body.completionPhotos || body.photos || body.afterPhotos || body.afterPhotoUrl);
  if (photos.length > 0) {
    b.completionPhotos = photos;
    b.afterPhotoUrl = photos[0];
    b.qcPhotos = { ...(b.qcPhotos || {}), after: photos };
  }
  const loc = sanitizeCompletionLocation(body.completionLocation || body.location);
  if (loc.latitude !== null && loc.longitude !== null) {
    b.completionLocation = {
      latitude: loc.latitude,
      longitude: loc.longitude,
      address: loc.address,
      capturedAt: loc.capturedAt ? loc.capturedAt.toISOString() : new Date().toISOString(),
    };
  }
  if (!b.completedAt) b.completedAt = new Date().toISOString();
  if (!b.techPayoutAmount || b.techPayoutAmount <= 0) {
    b.techPayoutAmount = Math.max(0, Math.round(Number(b.totalAmount || b.price || 0) * 0.25));
    b.techPayoutStatus = b.techPayoutStatus || 'pending';
  }
  b.updatedAt = new Date().toISOString();
  const userIds = [b.customerId?._id || b.customerId, req.user._id].filter(Boolean);
  const franchiseIds = (b.franchiseId?._id || b.franchiseId) ? [b.franchiseId?._id || b.franchiseId] : [];
  emitRealtimeEvent({ event: 'booking:updated', data: b, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  emitRealtimeEvent({ event: 'job:completed', data: b, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  emitRealtimeEvent({
    event: 'payout:updated',
    data: {
      bookingId: String(b._id),
      bookingCode: b.bookingCode,
      techPayoutAmount: b.techPayoutAmount,
      techPayoutStatus: b.techPayoutStatus,
    },
    userIds: [req.user._id],
    franchiseIds,
    roles: ['admin'],
  });
  return ok(res, 'Submitted to Service Supervisor for QC sign-off', b);
});

offlineHandler.patch('/bookings/:id/payout-status', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  if (req.user.role === 'franchise_owner' && req.user.franchiseId && (b.franchiseId?._id || b.franchiseId) !== req.user.franchiseId) {
    return fail(res, 'Forbidden: Booking belongs to another franchise', 403);
  }
  const techId = b.assignedTechId?._id || b.assignedTechId;
  if (!techId) return fail(res, 'No technician assigned to this booking', 400);
  const status = String(req.body?.status || '').trim().toLowerCase();
  if (!['pending', 'approved', 'paid'].includes(status)) return fail(res, 'Invalid payout status', 400);
  if (b.techPayoutStatus === 'paid' && status === 'paid') return ok(res, 'Payout already marked as paid', b);
  if (!b.techPayoutAmount || b.techPayoutAmount <= 0) {
    b.techPayoutAmount = Math.max(0, Math.round(Number(b.totalAmount || b.price || 0) * 0.25));
  }
  b.techPayoutStatus = status;
  if (status === 'paid') {
    b.techPayoutPaidAt = new Date().toISOString();
    b.techPayoutTxnId = String(req.body?.txnId || `TECHPAY-${Date.now()}`).slice(0, 80);
  }
  b.updatedAt = new Date().toISOString();
  const franchiseIds = (b.franchiseId?._id || b.franchiseId) ? [b.franchiseId?._id || b.franchiseId] : [];
  emitRealtimeEvent({
    event: 'payout:updated',
    data: {
      bookingId: String(b._id),
      bookingCode: b.bookingCode,
      techPayoutAmount: b.techPayoutAmount,
      techPayoutStatus: b.techPayoutStatus,
      techPayoutPaidAt: b.techPayoutPaidAt,
      techPayoutTxnId: b.techPayoutTxnId,
    },
    userIds: [techId],
    franchiseIds,
    roles: ['admin'],
  });
  if (status === 'paid') {
    pushOfflineNotification({
      userId: techId,
      targetRole: 'technician',
      title: `Payout Credited (${b.bookingCode})`,
      body: `₹${b.techPayoutAmount.toLocaleString('en-IN')} has been paid for job ${b.bookingCode}.`,
      category: 'payout',
      actionPath: '/earnings',
    });
  }
  return ok(res, `Technician payout marked as ${status}`, b);
});

offlineHandler.get('/technician/earnings', authorizeRoles('technician'), (req, res) => {
  const completedBookings = state.bookings.filter(
    (b) => (b.assignedTechId?._id || b.assignedTechId) === req.user._id && ['completed', 'delivered'].includes(b.status)
  );
  const jobEarnings = completedBookings.map((b) => {
    const amount = b.techPayoutAmount > 0 ? b.techPayoutAmount : Math.round(Number(b.totalAmount || b.price || 0) * 0.25);
    const pStatus = b.techPayoutStatus || 'pending';
    return {
      _id: `job-earn-${b._id}`,
      bookingId: String(b._id),
      jobId: b.bookingCode,
      service: b.serviceName || 'Car Service',
      serviceAmount: Number(b.totalAmount || b.price || 0),
      amount,
      status: pStatus === 'paid' ? 'Paid' : pStatus === 'approved' ? 'Approved' : 'Pending',
      payoutStatus: pStatus,
      paidAt: b.techPayoutPaidAt || null,
      txnId: b.techPayoutTxnId || '',
      date: b.completedAt || b.deliveredAt || b.scheduledDate,
      source: 'Workshop Payout',
    };
  });
  const referrals = state.referralPayouts.filter((p) => (p.technicianId?._id || p.technicianId) === req.user._id);
  const jobPaid = jobEarnings.filter((e) => e.payoutStatus === 'paid').reduce((s, e) => s + e.amount, 0);
  const jobPending = jobEarnings.filter((e) => e.payoutStatus !== 'paid').reduce((s, e) => s + e.amount, 0);
  const refEarned = referrals.reduce((s, p) => s + Number(p.rewardAmount || 0), 0);
  const refPaid = referrals.filter((p) => p.payoutStatus === 'paid').reduce((s, p) => s + Number(p.rewardAmount || 0), 0);
  return ok(res, 'Technician earnings fetched', {
    summary: {
      totalEarned: jobPaid + jobPending + refEarned,
      paidAmount: jobPaid + refPaid,
      pendingAmount: jobPending + Math.max(0, refEarned - refPaid),
      completedJobsCount: jobEarnings.length,
      referralTotal: refEarned,
    },
    jobEarnings,
    referralEarnings: referrals,
  });
});

offlineHandler.patch('/technician/availability', authorizeRoles('technician'), (req, res) => {
  const isOnDuty = req.body?.isOnDuty !== undefined ? Boolean(req.body.isOnDuty) : Boolean(req.body?.available);
  const tech = state.staff.find((s) => s._id === req.user._id);
  if (tech) tech.isOnDuty = isOnDuty;
  const userPayload = tech ? { ...tech } : { ...req.user, isOnDuty };
  delete userPayload.passwordHash;
  emitRealtimeEvent({
    event: 'technician:updated',
    data: userPayload,
    userIds: [req.user._id],
    franchiseIds: userPayload.franchiseId ? [userPayload.franchiseId?._id || userPayload.franchiseId] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, `Availability updated to ${isOnDuty ? 'Online' : 'Offline'}`, { user: userPayload, isOnDuty });
});

offlineHandler.patch('/bookings/:id/delay-update', authorizeRoles('service_sup', 'admin', 'franchise_owner'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  Object.assign(b, req.body, { slaStatus: 'delayed', updatedAt: new Date().toISOString() });
  emitRealtimeEvent({
    event: 'booking:updated',
    data: b,
    userIds: [b.customerId?._id || b.customerId, b.assignedTechId?._id || b.assignedTechId].filter(Boolean),
    franchiseIds: b.franchiseId?._id ? [b.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'Delay update saved', b);
});

offlineHandler.patch('/bookings/:id/qc-review', authorizeRoles('service_sup', 'admin'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  b.status = req.body.approved === false || req.body.decision === 'reject' ? 'rework_required' : 'completed';
  b.qcRemarks = String(req.body?.remarks || '').trim();
  b.serviceSupRemarks = b.qcRemarks;
  b.updatedAt = new Date().toISOString();
  emitRealtimeEvent({
    event: 'booking:updated',
    data: b,
    userIds: [b.customerId?._id || b.customerId, b.assignedTechId?._id || b.assignedTechId].filter(Boolean),
    franchiseIds: b.franchiseId?._id ? [b.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'QC review recorded', b);
});

offlineHandler.patch('/bookings/:id/deliver', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  b.status = 'delivered';
  b.deliveredAt = new Date().toISOString();
  b.updatedAt = new Date().toISOString();
  const gross = Number(b.totalAmount || b.price || 0);
  const royalty = Math.round(gross * 0.12);
  const net = gross - royalty;
  state.settlements.unshift({
    _id: `set-${Date.now()}`,
    bookingId: { _id: b._id, bookingCode: b.bookingCode },
    franchiseId: b.franchiseId,
    amount: gross,
    paymentStatus: 'paid',
    settlementStatus: 'pending',
    royaltyBreakdown: { grossAmount: gross, companyRoyalty: royalty, franchiseShare: net },
    createdAt: new Date().toISOString(),
  });
  state.ledgerEntries.unshift({
    _id: `ldg-${Date.now()}`,
    txnCode: `TXN-2026-${String(1000 + state.ledgerEntries.length)}`,
    direction: 'credit',
    category: 'service_payment',
    referenceType: 'ServiceBooking',
    referenceCode: b.bookingCode,
    userId: b.customerId,
    userRole: 'customer',
    franchiseId: b.franchiseId,
    grossAmount: gross,
    royaltyAmount: royalty,
    netAmount: net,
    gatewayOrBankRef: `PAY-${Date.now().toString().slice(-6)}`,
    settlementStatus: 'holding_window',
    deliveredAt: b.deliveredAt,
    notes: `Delivered booking ${b.bookingCode}`,
    createdAt: new Date().toISOString(),
  });
  emitRealtimeEvent({
    event: 'booking:updated',
    data: b,
    userIds: [b.customerId?._id || b.customerId, b.assignedTechId?._id || b.assignedTechId].filter(Boolean),
    franchiseIds: b.franchiseId?._id ? [b.franchiseId._id] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'Vehicle delivered & royalty settlement recorded', b);
});

// Memberships (Protected Customer)
offlineHandler.get('/memberships/my-memberships', authorizeRoles('customer'), (req, res) => {
  const list = (state.memberships || []).filter((m) => String(m.customerId) === String(req.user._id));
  return ok(res, 'My memberships', list);
});

offlineHandler.post('/memberships/purchase', authorizeRoles('customer'), (req, res) => {
  const { planId, vehicleId, paymentTransactionId, razorpay_payment_id } = req.body || {};
  if (!planId) return fail(res, 'planId is required', 400);
  const effectiveTxnId = razorpay_payment_id || paymentTransactionId;
  if (effectiveTxnId) {
    const existing = (state.memberships || []).find((m) => m.paymentTransactionId === effectiveTxnId);
    if (existing) {
      if (String(existing.customerId) !== String(req.user._id)) {
        return fail(res, 'Payment reference is already associated with another account', 409);
      }
      return ok(res, 'Membership already activated for this transaction', existing);
    }
  }
  const plan = (state.membershipPlans || []).find((p) => p._id === planId && p.isActive !== false);
  if (!plan) return fail(res, 'Selected membership plan is unavailable', 404);
  let vehicleSnapshot = {};
  if (vehicleId) {
    const v = state.vehicles.find((x) => x._id === vehicleId && String(x.ownerId) === String(req.user._id));
    if (v) {
      vehicleSnapshot = { brand: v.make || '', model: v.model || '', regNumber: v.registrationNumber || '', fuelType: v.fuelType || '' };
    }
  }
  const now = new Date();
  const expiryDate = addDurationOffline(now, plan.duration, plan.durationUnit);
  const totalCredits = {
    exteriorWash: plan.serviceCredits?.exteriorWash || 0,
    interiorCleaning: plan.serviceCredits?.interiorCleaning || 0,
  };
  const created = {
    _id: `mem-${Date.now()}`,
    membershipId: `MEM-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
    customerId: req.user._id,
    planId: plan._id,
    planSnapshot: {
      name: plan.name,
      price: plan.price,
      duration: plan.duration,
      durationUnit: plan.durationUnit,
      benefits: plan.benefits,
      priorityBooking: plan.priorityBooking,
    },
    vehicleId: vehicleId || null,
    vehicleSnapshot,
    purchaseDate: now.toISOString(),
    activationDate: now.toISOString(),
    expiryDate: expiryDate.toISOString(),
    totalCredits,
    usedCredits: { exteriorWash: 0, interiorCleaning: 0 },
    reservedCredits: { exteriorWash: 0, interiorCleaning: 0 },
    remainingCredits: { ...totalCredits },
    paymentTransactionId: effectiveTxnId || `TXN-${Date.now().toString(36).toUpperCase()}`,
    status: 'Active',
    createdAt: now.toISOString(),
  };
  if (!Array.isArray(state.memberships)) state.memberships = [];
  state.memberships.unshift(created);
  emitRealtimeEvent({
    event: 'membership:updated',
    data: created,
    userIds: [req.user._id],
    roles: ['admin', 'service_sup'],
  });
  pushOfflineCustomerNotification({
    userId: req.user._id,
    title: `${plan.name} Membership Activated`,
    body: `Membership ID ${created.membershipId} is active until ${expiryDate.toLocaleDateString('en-IN')}.`,
    category: 'service',
  });
  return ok(res, 'Membership activated', created, 201);
});

// Emergency Roadside Bookings (Protected GET + PATCH)
offlineHandler.get('/emergency-bookings', authorizeRoles('customer', 'franchise_owner', 'technician', 'service_sup', 'admin'), (req, res) => {
  let list = state.emergencyBookings;
  if (req.user.role === 'franchise_owner') {
    list = req.user.franchiseId
      ? state.emergencyBookings.filter((e) => !e.franchiseId || (e.franchiseId?._id || e.franchiseId) === req.user.franchiseId)
      : [];
  } else if (req.user.role === 'customer') {
    const userPhone = String(req.user.phone || '').replace(/\D/g, '').slice(-10);
    list = state.emergencyBookings.filter((e) => {
      if (e.customerId && String(e.customerId) === String(req.user._id)) return true;
      const ePhone = String(e.customerPhone || '').replace(/\D/g, '').slice(-10);
      return userPhone.length === 10 && ePhone === userPhone;
    });
  } else if (req.user.role === 'technician') {
    list = state.emergencyBookings.filter((e) => (e.assignedTechId?._id || e.assignedTechId) === req.user._id);
  }
  return ok(res, 'Emergency bookings fetched', list);
});

offlineHandler.patch('/emergency-bookings/:id/status', authorizeRoles('franchise_owner', 'service_sup', 'admin'), (req, res) => {
  const t = state.emergencyBookings.find((x) => x._id === req.params.id);
  if (!t) return fail(res, 'Emergency ticket not found', 404);
  if (req.user.role === 'franchise_owner' && req.user.franchiseId && t.franchiseId && (t.franchiseId?._id || t.franchiseId) !== req.user.franchiseId) {
    return fail(res, 'Forbidden: Ticket belongs to another franchise', 403);
  }
  const previousTechId = t.assignedTechId?._id || t.assignedTechId || null;
  const { status, assignedTechId, assignedTechName, etaMinutes } = req.body || {};
  let newTech = null;
  if (assignedTechId) {
    newTech = state.staff.find((s) => s._id === assignedTechId && s.role === 'technician');
    if (!newTech) return fail(res, 'Assigned technician not found', 404);
    if (newTech.isActive === false || newTech.accountStatus === 'suspended' || newTech.accountStatus === 'dismissed') {
      return fail(res, 'Cannot assign to an inactive or suspended technician', 400);
    }
    t.assignedTechId = { _id: newTech._id, name: newTech.name, phone: newTech.phone || '' };
    t.assignedTechName = newTech.name;
  } else if (typeof assignedTechName === 'string' && assignedTechName.trim()) {
    t.assignedTechName = assignedTechName.trim();
  }
  if (status) t.status = status;
  if (etaMinutes !== undefined && !Number.isNaN(Number(etaMinutes))) t.etaMinutes = Number(etaMinutes);
  t.updatedAt = new Date().toISOString();

  const currentTechId = t.assignedTechId?._id || t.assignedTechId || null;
  const isReassigned = Boolean(currentTechId && previousTechId && String(previousTechId) !== String(currentTechId));
  const userIds = [t.customerId, currentTechId, ...(isReassigned ? [previousTechId] : [])].filter(Boolean);
  const franchiseIds = (t.franchiseId?._id || t.franchiseId) ? [t.franchiseId?._id || t.franchiseId] : [];
  emitRealtimeEvent({ event: 'emergency:updated', data: t, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  if (newTech && (isReassigned || !previousTechId)) {
    emitRealtimeEvent({
      event: isReassigned ? 'job:reassigned' : 'emergency:assigned',
      data: {
        emergency: t,
        bookingId: String(t._id),
        previousTechId: previousTechId ? String(previousTechId) : null,
        newTechId: String(currentTechId),
      },
      userIds,
      franchiseIds,
      roles: ['admin', 'service_sup'],
    });
    pushOfflineNotification({
      userId: currentTechId,
      targetRole: 'technician',
      title: `Emergency Dispatch (${t.ticketCode})`,
      body: `${t.issueType} for ${t.vehicleModel} at ${t.locationText}.`,
      category: 'alert',
      priority: 'high',
      actionPath: '/jobs',
    });
  }
  return ok(res, 'Emergency ticket updated', t);
});

offlineHandler.patch('/emergency-bookings/:id/accept', authorizeRoles('technician'), (req, res) => {
  const t = state.emergencyBookings.find((x) => x._id === req.params.id);
  if (!t) return fail(res, 'Emergency ticket not found', 404);
  const assignedId = t.assignedTechId?._id || t.assignedTechId;
  if (!assignedId || String(assignedId) !== String(req.user._id)) {
    return fail(res, 'Forbidden: Emergency job is not assigned to you', 403);
  }
  if (['resolved', 'cancelled'].includes(t.status)) return fail(res, `Cannot accept a ${t.status} emergency ticket`, 409);
  t.status = 'accepted';
  if (!t.acceptedAt) t.acceptedAt = new Date().toISOString();
  t.updatedAt = t.acceptedAt;
  const userIds = [t.customerId, req.user._id].filter(Boolean);
  const franchiseIds = (t.franchiseId?._id || t.franchiseId) ? [t.franchiseId?._id || t.franchiseId] : [];
  emitRealtimeEvent({ event: 'emergency:updated', data: t, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  emitRealtimeEvent({ event: 'job:accepted', data: t, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  return ok(res, 'Emergency job accepted', t);
});

offlineHandler.patch('/emergency-bookings/:id/complete', authorizeRoles('technician'), (req, res) => {
  const t = state.emergencyBookings.find((x) => x._id === req.params.id);
  if (!t) return fail(res, 'Emergency ticket not found', 404);
  const assignedId = t.assignedTechId?._id || t.assignedTechId;
  if (!assignedId || String(assignedId) !== String(req.user._id)) {
    return fail(res, 'Forbidden: Emergency job is not assigned to you', 403);
  }
  if (t.status === 'cancelled') return fail(res, 'Cannot complete a cancelled ticket', 409);
  if (t.status === 'resolved' && t.completedAt) return fail(res, 'Emergency job already completed', 409);
  const body = req.body || {};
  const photos = sanitizeCompletionPhotos(body.completionPhotos || body.photos || body.afterPhotos || body.photoUrl);
  const loc = sanitizeCompletionLocation(body.completionLocation || body.location || { latitude: body.latitude, longitude: body.longitude, address: body.address });
  if (photos.length > 0) t.completionPhotos = photos;
  if (loc.latitude !== null && loc.longitude !== null) {
    t.completionLocation = {
      latitude: loc.latitude,
      longitude: loc.longitude,
      address: loc.address,
      capturedAt: loc.capturedAt ? loc.capturedAt.toISOString() : new Date().toISOString(),
    };
  }
  if (body.completionNotes || body.notes) {
    t.completionNotes = String(body.completionNotes || body.notes).trim().slice(0, 600);
  }
  const now = new Date().toISOString();
  t.status = 'resolved';
  t.completedAt = now;
  if (!t.acceptedAt) t.acceptedAt = now;
  t.updatedAt = now;
  const userIds = [t.customerId, req.user._id].filter(Boolean);
  const franchiseIds = (t.franchiseId?._id || t.franchiseId) ? [t.franchiseId?._id || t.franchiseId] : [];
  emitRealtimeEvent({ event: 'emergency:updated', data: t, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  emitRealtimeEvent({ event: 'job:completed', data: t, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
  return ok(res, 'Emergency job resolved', t);
});

// Franchise Owner dedicated endpoints
function computeOfflineFranchiseKpis(fId) {
  const bookings = fId ? state.bookings.filter((b) => (b.franchiseId?._id || b.franchiseId) === fId) : state.bookings;
  const staff = fId ? state.staff.filter((s) => (s.franchiseId?._id || s.franchiseId) === fId) : state.staff;
  const technicians = staff.filter((s) => s.role === 'technician');
  const availableTechnicians = technicians.filter(
    (t) => t.isActive !== false && t.accountStatus !== 'suspended' && t.accountStatus !== 'dismissed' && t.isOnDuty !== false
  );
  const services = ensureOfflineFranchiseServices().filter((s) => !fId || s.franchiseId === fId);
  const emergencies = fId ? state.emergencyBookings.filter((e) => (e.franchiseId?._id || e.franchiseId) === fId) : state.emergencyBookings;
  const storeOrders = fId ? state.storeOrders.filter((o) => (o.franchiseId?._id || o.franchiseId) === fId) : state.storeOrders;
  const activeStatuses = new Set(['assigned', 'accepted', 'in_progress', 'qc_pending', 'rework_required']);
  const completedStatuses = new Set(['completed', 'delivered']);
  const pendingStatuses = new Set(['booked', 'pending', 'awaiting_payment']);
  const revenue = bookings.reduce((s, b) => (b.status === 'cancelled' ? s : s + Number(b.totalAmount || b.price || 0)), 0);
  const collectedAmount = bookings.reduce((s, b) => s + Number(b.advancePaid || 0) + (b.balancePaid ? Number(b.balanceDue || 0) : 0), 0);
  const pendingPayments = bookings.reduce((s, b) => {
    if (b.status === 'cancelled' || b.paymentStatus === 'PAID' || b.paymentStatus === 'paid') return s;
    return s + Math.max(0, Number(b.balanceDue ?? (Number(b.totalAmount || b.price || 0) - Number(b.advancePaid || 0))));
  }, 0);
  return {
    bookings,
    staff,
    services,
    emergencies,
    storeOrders,
    kpis: {
      totalBookings: bookings.length,
      pendingBookings: bookings.filter((b) => pendingStatuses.has(b.status)).length,
      confirmedBookings: bookings.filter((b) => b.status === 'confirmed').length,
      activeJobs: bookings.filter((b) => activeStatuses.has(b.status)).length,
      completedJobs: bookings.filter((b) => completedStatuses.has(b.status)).length,
      cancelledBookings: bookings.filter((b) => b.status === 'cancelled').length,
      totalTechnicians: technicians.length,
      availableTechnicians: availableTechnicians.length,
      totalServices: services.length,
      emergencyBookings: emergencies.length,
      activeEmergencies: emergencies.filter((e) => !['resolved', 'completed', 'cancelled'].includes(e.status)).length,
      revenue,
      collectedAmount,
      pendingPayments,
      storeOrders: storeOrders.length,
      pendingStoreOrders: storeOrders.filter((o) => ['pending_verification', 'pending', 'processing'].includes(o.status)).length,
    },
  };
}

offlineHandler.get('/franchise/dashboard', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const fId = req.user.franchiseId;
  const franchise = fId ? state.franchises.find((f) => f._id === fId) : state.franchises[0];
  const inventory = fId ? state.franchiseInventory.filter((i) => i.franchiseId === fId) : state.franchiseInventory;
  const { bookings, staff, emergencies, storeOrders, kpis } = computeOfflineFranchiseKpis(fId);
  return ok(res, 'Franchise dashboard loaded', { franchise, bookings, staff, inventory, emergencies, storeOrders, kpis });
});

offlineHandler.get('/franchise/reports', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const fId = req.user.franchiseId;
  const { bookings, staff, storeOrders, kpis } = computeOfflineFranchiseKpis(fId);
  const technicians = staff.filter((s) => s.role === 'technician');
  const completionRate = kpis.totalBookings > 0 ? Math.round((kpis.completedJobs / kpis.totalBookings) * 100) : 0;
  const cancellationRate = kpis.totalBookings > 0 ? Math.round((kpis.cancelledBookings / kpis.totalBookings) * 100) : 0;
  const avgTicketSize = kpis.totalBookings > 0 ? Math.round(kpis.revenue / Math.max(1, kpis.totalBookings - kpis.cancelledBookings)) : 0;
  const totalProcurementSpend = storeOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  const byCategory = {};
  bookings.forEach((b) => {
    const cat = b.servicePackage?.category || b.servicePackage?.categoryName || b.serviceName || 'General Service';
    byCategory[cat] = byCategory[cat] || { category: cat, count: 0, revenue: 0 };
    byCategory[cat].count += 1;
    if (b.status !== 'cancelled') byCategory[cat].revenue += Number(b.totalAmount || b.price || 0);
  });
  const techPerformance = technicians.map((t) => {
    const assigned = bookings.filter((b) => (b.assignedTechId?._id || b.assignedTechId) === t._id);
    const completed = assigned.filter((b) => ['completed', 'delivered'].includes(b.status));
    return {
      technicianId: t._id,
      name: t.name,
      code: t.employeeCode || '',
      assignedJobs: assigned.length,
      completedJobs: completed.length,
      revenue: completed.reduce((s, b) => s + Number(b.totalAmount || b.price || 0), 0),
      payoutTotal: completed.reduce((s, b) => s + Number(b.techPayoutAmount || 0), 0),
    };
  });
  return ok(res, 'Franchise reports generated', {
    kpis,
    completionRate,
    cancellationRate,
    avgTicketSize,
    totalProcurementSpend,
    byCategory: Object.values(byCategory).sort((a, b) => b.revenue - a.revenue),
    techPerformance,
    generatedAt: new Date().toISOString(),
  });
});

offlineHandler.get('/franchise/center', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const fId = req.user.franchiseId;
  const franchise = fId ? state.franchises.find((f) => f._id === fId) : state.franchises[0];
  if (!franchise) return fail(res, 'Franchise not found', 404);
  return ok(res, 'Service center profile fetched', franchise);
});

const updateOfflineCenter = (req, res) => {
  const fId = req.user.franchiseId;
  const franchise = fId ? state.franchises.find((f) => f._id === fId) : state.franchises[0];
  if (!franchise) return fail(res, 'Franchise not found', 404);
  const body = req.body || {};
  ['garageName', 'address', 'city', 'state', 'district', 'pincode', 'phone', 'operatingHours', 'partnerProfile'].forEach((k) => {
    if (typeof body[k] === 'string' && body[k].trim()) franchise[k] = body[k].trim().slice(0, 300);
  });
  if (body.latitude !== undefined && Number.isFinite(Number(body.latitude))) franchise.latitude = Number(body.latitude);
  if (body.longitude !== undefined && Number.isFinite(Number(body.longitude))) franchise.longitude = Number(body.longitude);
  if (Array.isArray(body.supportedModes)) franchise.supportedModes = body.supportedModes.filter((m) => ['shop_visit', 'doorstep'].includes(m));
  if (typeof body.isOpen === 'boolean') franchise.isActive = body.isOpen;
  franchise.updatedAt = new Date().toISOString();
  emitRealtimeEvent({ event: 'franchise:updated', data: franchise, userIds: [req.user._id], franchiseIds: [franchise._id], roles: ['admin', 'service_sup'] });
  return ok(res, 'Service center updated', franchise);
};
offlineHandler.put('/franchise/center', authorizeRoles('franchise_owner', 'admin'), updateOfflineCenter);
offlineHandler.patch('/franchise/center', authorizeRoles('franchise_owner', 'admin'), updateOfflineCenter);

offlineHandler.get('/franchise/inventory', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const fId = req.user.franchiseId;
  const items = fId ? state.franchiseInventory.filter((i) => i.franchiseId === fId) : state.franchiseInventory;
  return ok(res, 'Inventory fetched', items);
});

offlineHandler.post('/franchise/inventory', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const body = req.body || {};
  const productName = String(body.productName || body.name || '').trim();
  if (!productName) return fail(res, 'Product name is required');
  const targetFr = req.user.franchiseId || 'fr-01';
  const created = {
    _id: `inv-${Date.now()}`,
    franchiseId: targetFr,
    productName,
    category: String(body.category || 'Consumables'),
    quantity: Math.max(0, Number(body.quantity ?? body.stock ?? 0)),
    unit: String(body.unit || 'pcs'),
    purchasePrice: Math.max(0, Number(body.purchasePrice ?? body.unitPrice ?? body.price ?? 0)),
    supplier: String(body.supplier || 'FIC Central Supply'),
    minStock: Math.max(0, Number(body.minStock ?? 5)),
    updatedAt: new Date().toISOString(),
  };
  state.franchiseInventory.unshift(created);
  emitRealtimeEvent({ event: 'inventory:updated', data: { action: 'created', item: created }, franchiseIds: [targetFr], roles: ['admin', 'service_sup'] });
  return ok(res, 'Inventory item added', created, 201);
});

offlineHandler.patch('/franchise/inventory/:id', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const item = state.franchiseInventory.find((i) => i._id === req.params.id);
  if (!item) return fail(res, 'Inventory item not found', 404);
  if (req.user.role === 'franchise_owner' && req.user.franchiseId && item.franchiseId !== req.user.franchiseId) {
    return fail(res, 'Forbidden: Inventory item belongs to another franchise', 403);
  }
  const body = req.body || {};
  if (body.stock !== undefined && Number.isFinite(Number(body.stock))) {
    item.quantity = Math.max(0, Number(body.stock));
  } else if (body.delta !== undefined) {
    item.quantity = Math.max(0, Number(item.quantity || 0) + Number(body.delta || 0));
  }
  if (body.unitPrice !== undefined && Number.isFinite(Number(body.unitPrice))) item.purchasePrice = Math.max(0, Number(body.unitPrice));
  if (body.purchasePrice !== undefined && Number.isFinite(Number(body.purchasePrice))) item.purchasePrice = Math.max(0, Number(body.purchasePrice));
  if (body.minStock !== undefined && Number.isFinite(Number(body.minStock))) item.minStock = Math.max(0, Number(body.minStock));
  if (typeof body.productName === 'string' && body.productName.trim()) item.productName = body.productName.trim();
  item.updatedAt = new Date().toISOString();
  emitRealtimeEvent({ event: 'inventory:updated', data: { action: 'updated', item }, franchiseIds: [item.franchiseId], roles: ['admin', 'service_sup'] });
  return ok(res, 'Inventory stock updated', item);
});

offlineHandler.get('/franchise/insurance', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const fId = req.user.franchiseId;
  const leads = fId
    ? state.insuranceLeads.filter((l) => (l.franchiseId?._id || l.franchiseId) === fId)
    : state.insuranceLeads;
  return ok(res, 'Insurance enquiries fetched', leads);
});

// Insurance Supervisor, Technician Referrals & Plans
const OFFLINE_ALLOWED_FUEL = new Set(['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid']);
const OFFLINE_ALLOWED_POLICY = new Set(['New Car', 'Renewal', 'Expired']);
const OFFLINE_ALLOWED_PLAN = new Set(['Zero-Dep', 'Comprehensive', 'Standalone OD', 'Third-Party']);
const OFFLINE_ALLOWED_NCB = new Set([0, 20, 25, 35, 45, 50]);
const OFFLINE_ALLOWED_STATUS = new Set([
  'new',
  'contacted',
  'filling_in_app',
  'details_collected',
  'otp_pending',
  'call_for_otp',
  'quoted',
  'quote_sent',
  'payment_completed',
  'policy_issued',
  'rejected',
]);
const OFFLINE_ALLOWED_PAYMENT_METHODS = new Set(['UPI', 'Credit / Debit Card', 'Net Banking']);

function offlineCustomerOwnsLead(user, lead) {
  if (!user || !lead) return false;
  if (lead.customerId && String(lead.customerId) === String(user._id)) return true;
  if (lead.referredBy && String(lead.referredBy) === String(user._id)) return true;
  const userPhone = String(user.phone || '').replace(/\D/g, '').slice(-10);
  const leadPhone = String(lead.customerPhone || '').replace(/\D/g, '').slice(-10);
  return userPhone.length === 10 && leadPhone === userPhone;
}

offlineHandler.get('/insurance/leads', (req, res) => {
  if (req.user.role === 'service_sup') {
    return fail(res, 'Forbidden: insufficient role permissions', 403);
  }
  let list = state.insuranceLeads;
  if (req.user.role === 'technician' || req.user.role === 'franchise_owner') {
    list = state.insuranceLeads.filter(
      (l) => (l.referredByTechId?._id || l.referredByTechId) === req.user._id || (l.referredBy?._id || l.referredBy) === req.user._id || (l.customerId?._id || l.customerId) === req.user._id
    );
  } else if (req.user.role === 'customer') {
    list = state.insuranceLeads.filter((l) => offlineCustomerOwnsLead(req.user, l));
  }
  return ok(res, 'Insurance leads fetched', list.map(serializeLeadForClient));
});

offlineHandler.get('/insurance/daily-reports/metrics', authorizeRoles('insurance_sup', 'admin'), (_req, res) => {
  const leads = state.insuranceLeads || [];
  const issued = leads.filter((l) => l.status === 'policy_issued' || l.stage === 'policy_issued');
  const totalPremium = issued.reduce((sum, l) => sum + Number(l.policyDetails?.finalPremium || l.quotedPremium || 0), 0);
  const ficEarnings = issued.reduce((sum, l) => sum + Math.round(Number(l.policyDetails?.finalPremium || l.quotedPremium || 0) * 0.12), 0);
  return ok(res, 'Daily metrics calculated', {
    leadsHandled: leads.length,
    quotesShared: leads.filter((l) => Number(l.quotedPremium || 0) > 0).length,
    policiesIssued: issued.length,
    claimsAssisted: 0,
    cashlessClaims: 0,
    expiringSoon: 0,
    totalPremium,
    ficEarnings,
    referralPayouts: 0,
    netEarnings: ficEarnings,
  });
});

offlineHandler.get('/insurance/daily-reports', authorizeRoles('insurance_sup', 'admin'), (_req, res) => {
  return ok(res, 'Daily reports fetched', state.insuranceDailyReports || []);
});

offlineHandler.post('/insurance/daily-reports', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const body = req.body || {};
  const today = new Date().toISOString().slice(0, 10);
  const reportDate = String(body.reportDate || today).slice(0, 20);
  if (!Array.isArray(state.insuranceDailyReports)) state.insuranceDailyReports = [];
  const existingIdx = state.insuranceDailyReports.findIndex(
    (r) => r.reportDate === reportDate && String(r.supervisorId || '') === String(req.user?._id || '')
  );
  const issued = (state.insuranceLeads || []).filter((l) => l.status === 'policy_issued' || l.stage === 'policy_issued');
  const totalPremium = issued.reduce((sum, l) => sum + Number(l.policyDetails?.finalPremium || l.quotedPremium || 0), 0);
  const ficEarnings = issued.reduce((sum, l) => sum + Number(l.policyDetails?.commissionEarned || Math.round(Number(l.policyDetails?.finalPremium || l.quotedPremium || 0) * 0.12)), 0);
  const doc = {
    _id: existingIdx >= 0 ? state.insuranceDailyReports[existingIdx]._id : `idr-${Date.now()}`,
    reportCode: existingIdx >= 0 ? state.insuranceDailyReports[existingIdx].reportCode : `IDR-${1001 + state.insuranceDailyReports.length}`,
    supervisorId: req.user?._id || 'insurance_sup',
    supervisorName: req.user?.name || 'Insurance Supervisor',
    reportDate,
    deskStatus: String(body.deskStatus || 'On Track').slice(0, 40),
    leadsHandled: (state.insuranceLeads || []).length,
    quotesShared: (state.insuranceLeads || []).filter((l) => Number(l.quotedPremium || 0) > 0).length,
    policiesIssued: issued.length,
    claimsAssisted: 0,
    totalPremium,
    ficEarnings,
    referralPayouts: 0,
    netEarnings: ficEarnings,
    dailySummary: String(body.dailySummary || '').trim().slice(0, 1000),
    issuesNeeded: String(body.issuesNeeded || '').trim().slice(0, 1000),
    status: 'Submitted',
    adminReviewNotes: '',
    submittedAt: new Date().toISOString(),
  };
  if (existingIdx >= 0) state.insuranceDailyReports[existingIdx] = doc;
  else state.insuranceDailyReports.unshift(doc);
  return ok(res, 'Daily report submitted to Main Admin', doc, existingIdx >= 0 ? 200 : 201);
});

offlineHandler.patch('/insurance/daily-reports/:id/review', authorizeRoles('admin'), (req, res) => {
  if (!Array.isArray(state.insuranceDailyReports)) state.insuranceDailyReports = [];
  const doc = state.insuranceDailyReports.find((r) => String(r._id) === String(req.params.id));
  if (!doc) return fail(res, 'Report not found', 404);
  doc.status = 'Reviewed';
  doc.adminReviewNotes = String(req.body?.adminReviewNotes || '').trim().slice(0, 1000);
  doc.reviewedAt = new Date().toISOString();
  doc.reviewedBy = req.user?.name || 'Main Admin';
  return ok(res, 'Daily report marked as Reviewed', doc);
});

offlineHandler.post('/insurance/leads', (req, res) => {
  const body = req.body || {};
  const customerName = String(body.customerName || '').trim().slice(0, 100);
  const customerPhone = String(body.customerPhone || '').replace(/\D/g, '').slice(-10);
  const vehicleRegNo = String(body.vehicleRegNo || body.vehicleReg || body.regNumber || '')
    .trim()
    .toUpperCase()
    .slice(0, 24);
  if (customerName.length < 2 || customerPhone.length < 10 || vehicleRegNo.length < 3) {
    return fail(res, 'Customer name, 10-digit mobile number, and registration number are required');
  }
  const carMake = String(body.carMake || '').trim().slice(0, 60);
  const carModel = String(body.carModel || '').trim().slice(0, 60);
  const carVariant = String(body.carVariant || '').trim().slice(0, 60);
  const fuelType = OFFLINE_ALLOWED_FUEL.has(String(body.fuelType || '')) ? String(body.fuelType) : 'Petrol';
  const rawYear = Number(body.regYear);
  const regYear = Number.isFinite(rawYear) && rawYear >= 1995 && rawYear <= 2030 ? Math.round(rawYear) : new Date().getFullYear();
  const rtoCode = String(body.rtoCode || vehicleRegNo.slice(0, 5) || '').trim().toUpperCase().slice(0, 16);
  const policyType = OFFLINE_ALLOWED_POLICY.has(String(body.policyType || '')) ? String(body.policyType) : 'Renewal';
  const planType = OFFLINE_ALLOWED_PLAN.has(String(body.planType || '')) ? String(body.planType) : 'Zero-Dep';
  const previousExpiryDate = String(body.previousExpiryDate || '').trim().slice(0, 20);
  const claimMadeLastYear = Boolean(body.claimMadeLastYear);
  const rawNcb = Number(body.ncbPercent);
  const ncbPercent = claimMadeLastYear ? 0 : OFFLINE_ALLOWED_NCB.has(rawNcb) ? rawNcb : 25;

  const isTech = req.user.role === 'technician';
  const rewardCfg = state.techReferralConfig;
  const lockedReward =
    isTech && rewardCfg.isEnabled
      ? rewardCfg.rewardMode === 'tiered'
        ? Number(rewardCfg.tieredAmounts?.comprehensive || 400)
        : Number(rewardCfg.fixedAmount || 400)
      : 0;
  const franchiseObj = state.franchises.find((f) => f._id === req.user.franchiseId);
  const created = {
    _id: `ins-${Date.now()}`,
    leadCode: `INS-${500 + state.insuranceLeads.length}`,
    customerId: req.user.role === 'customer' ? req.user._id : null,
    referredBy: req.user._id,
    referrerRole: req.user.role,
    source: isTech ? 'Technician Referral' : String(body.source || 'Website Quote Form').slice(0, 60),
    customerName,
    customerPhone,
    vehicleRegNo,
    carMake,
    carModel,
    carVariant,
    fuelType,
    regYear,
    rtoCode,
    vehicleModel: [carMake, carModel, carVariant].filter(Boolean).join(' ') || String(body.vehicleMakeModel || body.vehicleModel || '').trim(),
    inquiryType: policyType,
    policyType,
    previousExpiryDate,
    planType,
    claimMadeLastYear,
    ncbPercent,
    insurerName: String(body.insurerName || '').trim().slice(0, 80),
    idvAmount: Number(body.idvAmount || 0),
    quotedPremium: Number(body.quotedPremium || 0),
    policyNumber: '',
    nextExpiryDate: '',
    ficEarnings: 0,
    addons: [],
    otpCallCount: 0,
    lastOtpNote: '',
    inspectionStatus: policyType === 'Expired' ? 'Photos Requested' : 'Not Required',
    status: 'new',
    paymentStatus: 'unpaid',
    paidAmount: 0,
    paymentMethod: '',
    paymentTransactionId: '',
    paidAt: null,
    docs: {
      rcCopyUrl: '',
      prevPolicyUrl: '',
      issuedPolicyPdfUrl: '',
      issuedPolicyFileName: '',
      issuedPolicyMimeType: '',
      issuedPolicyData: '',
      issuedPolicyUploadedAt: null,
    },
    referredByTechId: isTech ? { _id: req.user._id, name: req.user.name, phone: req.user.phone } : null,
    franchiseId: franchiseObj ? { _id: franchiseObj._id, garageName: franchiseObj.garageName } : null,
    lockedRewardAmount: lockedReward,
    notes: String(body.notes || '').trim().slice(0, 1000),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.insuranceLeads.unshift(created);
  const serialized = serializeLeadForClient(created);
  emitRealtimeEvent({
    event: 'insurance:updated',
    data: { action: 'created', lead: serialized },
    userIds: [created.customerId, created.referredBy].filter(Boolean),
    roles: ['admin', 'insurance_sup'],
  });
  return ok(
    res,
    isTech
      ? `Insurance referral logged (locked reward: ₹${lockedReward} upon policy issuance)`
      : 'Insurance request submitted to Insurance Supervisor',
    serialized,
    201
  );
});

offlineHandler.put('/insurance/leads/:id', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const lead = state.insuranceLeads.find((l) => l._id === req.params.id);
  if (!lead) return fail(res, 'Insurance lead not found', 404);
  const prevStatus = lead.status;
  const body = req.body || {};

  if (body.status !== undefined && OFFLINE_ALLOWED_STATUS.has(String(body.status))) {
    lead.status = String(body.status);
  }
  if (body.insurerName !== undefined) lead.insurerName = String(body.insurerName).trim().slice(0, 80);
  if (body.idvAmount !== undefined && Number.isFinite(Number(body.idvAmount))) {
    lead.idvAmount = Math.max(0, Math.round(Number(body.idvAmount)));
  }
  if (body.quotedPremium !== undefined && Number.isFinite(Number(body.quotedPremium))) {
    lead.quotedPremium = Math.max(0, Math.round(Number(body.quotedPremium)));
  }
  if (body.ficEarnings !== undefined && Number.isFinite(Number(body.ficEarnings))) {
    lead.ficEarnings = Math.max(0, Math.round(Number(body.ficEarnings)));
  }
  if (body.policyNumber !== undefined) lead.policyNumber = String(body.policyNumber).trim().slice(0, 80);
  if (body.nextExpiryDate !== undefined) lead.nextExpiryDate = String(body.nextExpiryDate).trim().slice(0, 20);
  if (body.planType !== undefined && OFFLINE_ALLOWED_PLAN.has(String(body.planType))) {
    lead.planType = String(body.planType);
  }
  if (Array.isArray(body.addons)) {
    lead.addons = body.addons.slice(0, 12).map((a) => String(a).trim().slice(0, 60)).filter(Boolean);
  }
  if (body.lastOtpNote !== undefined) {
    lead.lastOtpNote = String(body.lastOtpNote).trim().slice(0, 400);
    lead.otpCallCount = Math.min(100, Number(lead.otpCallCount || 0) + 1);
  }
  if (body.inspectionStatus !== undefined) {
    lead.inspectionStatus = String(body.inspectionStatus).trim().slice(0, 80);
  }
  if (body.notes !== undefined) lead.notes = String(body.notes).trim().slice(0, 1000);

  if (body.policyDocument && typeof body.policyDocument === 'object') {
    const validated = validateUploadedPolicyDoc(body.policyDocument);
    if (!validated.ok) return fail(res, validated.error, 400);
    lead.docs = {
      ...(lead.docs || {}),
      issuedPolicyFileName: validated.fileName,
      issuedPolicyMimeType: validated.mimeType,
      issuedPolicyData: validated.base64Data,
      issuedPolicyUploadedAt: new Date().toISOString(),
    };
  }
  lead.updatedAt = new Date().toISOString();

  if (prevStatus !== 'policy_issued' && lead.status === 'policy_issued' && lead.referredByTechId && lead.lockedRewardAmount > 0) {
    state.referralPayouts.unshift({
      _id: `ref-${Date.now()}`,
      leadId: { _id: lead._id, leadCode: lead.leadCode, vehicleRegNo: lead.vehicleRegNo, customerName: lead.customerName },
      technicianId: lead.referredByTechId,
      franchiseId: lead.franchiseId || { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar' },
      rewardAmount: lead.lockedRewardAmount,
      payoutStatus: 'approved_pending_payout',
      createdAt: new Date().toISOString(),
    });
  }
  const serialized = serializeLeadForClient(lead);
  emitRealtimeEvent({
    event: 'insurance:updated',
    data: { action: 'updated', lead: serialized },
    userIds: [lead.customerId, lead.referredBy].filter(Boolean),
    roles: ['admin', 'insurance_sup'],
  });
  return ok(res, 'Insurance lead updated', serialized);
});

offlineHandler.post('/insurance/leads/:id/pay', authorizeRoles('customer'), (req, res) => {
  const lead = state.insuranceLeads.find((l) => l._id === req.params.id);
  if (!lead) return fail(res, 'Insurance request not found', 404);
  if (!offlineCustomerOwnsLead(req.user, lead)) {
    return fail(res, 'Forbidden: you can only pay for your own insurance request', 403);
  }
  if (lead.status === 'rejected') {
    return fail(res, 'Cannot pay for a rejected insurance request', 400);
  }
  if (lead.paymentStatus === 'paid') {
    return ok(res, 'Payment already completed for this insurance request', serializeLeadForClient(lead));
  }
  const payableAmount = Number(lead.quotedPremium || 0);
  if (!Number.isFinite(payableAmount) || payableAmount <= 0) {
    return fail(res, 'Payment is available once the Insurance Supervisor updates your quote amount', 400);
  }
  const rawMethod = String(req.body?.paymentMethod || 'UPI').trim();
  const paymentMethod = OFFLINE_ALLOWED_PAYMENT_METHODS.has(rawMethod) ? rawMethod : 'UPI';
  const txnSuffix = `${Date.now().toString(36).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`;

  lead.paymentStatus = 'paid';
  lead.paidAmount = payableAmount;
  lead.paymentMethod = paymentMethod;
  lead.paymentTransactionId = `PAY-INS-${txnSuffix}`;
  lead.paidAt = new Date().toISOString();
  if (lead.status !== 'policy_issued') {
    lead.status = 'payment_completed';
  }
  lead.updatedAt = new Date().toISOString();

  const serialized = serializeLeadForClient(lead);
  emitRealtimeEvent({
    event: 'insurance:updated',
    data: { action: 'paid', lead: serialized },
    userIds: [lead.customerId, lead.referredBy].filter(Boolean),
    roles: ['admin', 'insurance_sup'],
  });
  return ok(res, 'Insurance payment completed successfully', serialized);
});

offlineHandler.post('/insurance/leads/:id/document', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const lead = state.insuranceLeads.find((l) => l._id === req.params.id);
  if (!lead) return fail(res, 'Insurance lead not found', 404);
  const body = req.body || {};
  const validated = validateUploadedPolicyDoc(body);
  if (!validated.ok) return fail(res, validated.error, 400);

  const prevStatus = lead.status;
  lead.docs = {
    ...(lead.docs || {}),
    issuedPolicyFileName: validated.fileName,
    issuedPolicyMimeType: validated.mimeType,
    issuedPolicyData: validated.base64Data,
    issuedPolicyUploadedAt: new Date().toISOString(),
  };
  if (body.policyNumber !== undefined && String(body.policyNumber).trim()) {
    lead.policyNumber = String(body.policyNumber).trim().slice(0, 80);
  }
  if (body.insurerName !== undefined && String(body.insurerName).trim()) {
    lead.insurerName = String(body.insurerName).trim().slice(0, 80);
  }
  if (body.nextExpiryDate !== undefined && String(body.nextExpiryDate).trim()) {
    lead.nextExpiryDate = String(body.nextExpiryDate).trim().slice(0, 20);
  }
  if (body.quotedPremium !== undefined && Number.isFinite(Number(body.quotedPremium)) && Number(body.quotedPremium) > 0) {
    lead.quotedPremium = Math.round(Number(body.quotedPremium));
  }
  if (body.ficEarnings !== undefined && Number.isFinite(Number(body.ficEarnings))) {
    lead.ficEarnings = Math.max(0, Math.round(Number(body.ficEarnings)));
  }
  if (body.markIssued !== false) {
    lead.status = 'policy_issued';
  }
  lead.updatedAt = new Date().toISOString();

  if (prevStatus !== 'policy_issued' && lead.status === 'policy_issued' && lead.referredByTechId && lead.lockedRewardAmount > 0) {
    state.referralPayouts.unshift({
      _id: `ref-${Date.now()}`,
      leadId: { _id: lead._id, leadCode: lead.leadCode, vehicleRegNo: lead.vehicleRegNo, customerName: lead.customerName },
      technicianId: lead.referredByTechId,
      franchiseId: lead.franchiseId || { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar' },
      rewardAmount: lead.lockedRewardAmount,
      payoutStatus: 'approved_pending_payout',
      createdAt: new Date().toISOString(),
    });
  }

  const serialized = serializeLeadForClient(lead);
  emitRealtimeEvent({
    event: 'insurance:updated',
    data: { action: 'document_uploaded', lead: serialized },
    userIds: [lead.customerId, lead.referredBy].filter(Boolean),
    roles: ['admin', 'insurance_sup'],
  });
  return ok(res, 'Car insurance document uploaded and shared with customer', serialized);
});

offlineHandler.get('/insurance/leads/:id/document', (req, res) => {
  const lead = state.insuranceLeads.find((l) => l._id === req.params.id);
  if (!lead) return fail(res, 'Insurance policy not found', 404);
  const isStaff = req.user.role === 'insurance_sup' || req.user.role === 'admin';
  if (!isStaff && !offlineCustomerOwnsLead(req.user, lead)) {
    return fail(res, 'Forbidden: you do not have access to this policy document', 403);
  }

  const uploadedData = lead.docs?.issuedPolicyData;
  const uploadedMime = lead.docs?.issuedPolicyMimeType || 'application/pdf';
  const fallbackName = `${String(lead.vehicleRegNo || 'Vehicle').replace(/[^A-Za-z0-9_-]/g, '_')}_Car_Insurance_Policy.pdf`;
  const fileName = sanitizePolicyFilename(lead.docs?.issuedPolicyFileName || fallbackName, uploadedMime);

  let fileBuffer = null;
  let contentType = uploadedMime;

  if (uploadedData) {
    fileBuffer = Buffer.from(uploadedData, 'base64');
  } else if (lead.status === 'policy_issued') {
    fileBuffer = buildFallbackPolicyPdfBuffer(lead);
    contentType = 'application/pdf';
  } else {
    return fail(res, 'Policy document has not been uploaded by the Insurance Supervisor yet', 404);
  }

  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  return res.status(200).send(fileBuffer);
});

offlineHandler.get('/technician/referral-earnings', authorizeRoles('technician'), (req, res) => {
  const myLeads = state.insuranceLeads.filter((l) => (l.referredByTechId?._id || l.referredByTechId) === req.user._id);
  const myPayouts = state.referralPayouts.filter((p) => (p.technicianId?._id || p.technicianId) === req.user._id);
  const totalEarned = myPayouts.reduce((s, p) => s + Number(p.rewardAmount || 0), 0);
  const paidAmount = myPayouts.filter((p) => p.payoutStatus === 'paid').reduce((s, p) => s + Number(p.rewardAmount || 0), 0);
  return ok(res, 'Technician referral earnings fetched', {
    config: state.techReferralConfig,
    totalEarned,
    paidAmount,
    pendingAmount: totalEarned - paidAmount,
    leads: myLeads,
    payouts: myPayouts,
  });
});

offlineHandler.get('/insurance/applications', authorizeRoles('insurance_sup', 'admin'), (req, res) =>
  ok(res, 'Insurance applications fetched', state.insuranceApplications)
);
offlineHandler.patch('/insurance/applications/:id', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const item = state.insuranceApplications.find((a) => a._id === req.params.id);
  if (!item) return fail(res, 'Application not found', 404);
  Object.assign(item, req.body, { updatedAt: new Date().toISOString() });
  return ok(res, 'Application updated', item);
});

offlineHandler.get('/insurance/catalog-plans', authorizeRoles('insurance_sup', 'admin'), (req, res) =>
  ok(res, 'Catalog plans fetched', state.insuranceCatalogPlans)
);
offlineHandler.post('/insurance/catalog-plans', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const created = {
    _id: `plan-${Date.now()}`,
    isActive: true,
    showOnLanding: true,
    ...req.body,
    updatedAt: new Date().toISOString(),
  };
  state.insuranceCatalogPlans.unshift(created);
  return ok(res, 'Insurance catalog plan created', created, 201);
});
offlineHandler.put('/insurance/catalog-plans/:id', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const p = state.insuranceCatalogPlans.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Plan not found', 404);
  Object.assign(p, req.body, { updatedAt: new Date().toISOString() });
  return ok(res, 'Plan updated', p);
});
offlineHandler.patch('/insurance/catalog-plans/:id', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const p = state.insuranceCatalogPlans.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Plan not found', 404);
  Object.assign(p, req.body, { updatedAt: new Date().toISOString() });
  return ok(res, 'Plan updated', p);
});

offlineHandler.get('/insurance/car-model-policies', authorizeRoles('insurance_sup', 'admin'), (req, res) =>
  ok(res, 'Car model policies fetched', state.carModelPolicies)
);
offlineHandler.post('/insurance/car-model-policies', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const created = { _id: `cmp-${Date.now()}`, isActive: true, ...req.body };
  state.carModelPolicies.unshift(created);
  return ok(res, 'Car model policy added', created, 201);
});
offlineHandler.put('/insurance/car-model-policies/:id', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const p = state.carModelPolicies.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Policy not found', 404);
  Object.assign(p, req.body);
  return ok(res, 'Policy updated', p);
});
offlineHandler.delete('/insurance/car-model-policies/:id', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const idx = state.carModelPolicies.findIndex((x) => x._id === req.params.id);
  if (idx === -1) return fail(res, 'Policy not found', 404);
  state.carModelPolicies.splice(idx, 1);
  return ok(res, 'Policy removed', { deleted: true });
});

offlineHandler.get('/insurance/earnings-summary', authorizeRoles('insurance_sup', 'admin'), (req, res) => {
  const issued = state.insuranceLeads.filter((l) => l.status === 'policy_issued');
  const totalPremium = issued.reduce((s, l) => s + Number(l.estimatedPremium || 14500), 0);
  const commissionEarned = Math.round(totalPremium * 0.12);
  const totalReferrals = state.referralPayouts.reduce((s, p) => s + Number(p.rewardAmount || 0), 0);
  return ok(res, 'Insurance earnings summary fetched', {
    totalLeads: state.insuranceLeads.length,
    policiesIssued: issued.length,
    pendingApplications: state.insuranceApplications.filter((a) => a.status !== 'issued' && a.status !== 'rejected').length,
    totalPremium,
    commissionEarned,
    totalReferrals,
  });
});

offlineHandler.get('/insurance/admin-reports', authorizeRoles('insurance_sup', 'admin'), (req, res) =>
  ok(res, 'Insurance admin reports fetched', state.insuranceAdminReports)
);
offlineHandler.post('/insurance/admin-reports', authorizeRoles('insurance_sup'), (req, res) => {
  const created = {
    _id: `irep-${Date.now()}`,
    reportCode: `INS-RPT-2026-${String(state.insuranceAdminReports.length + 1).padStart(2, '0')}`,
    submittedBy: { _id: req.user._id, name: req.user.name },
    status: 'submitted',
    ...req.body,
    createdAt: new Date().toISOString(),
  };
  state.insuranceAdminReports.unshift(created);
  return ok(res, 'Insurance report submitted to Main Admin', created, 201);
});
offlineHandler.get('/service-sup/daily-reports', authorizeRoles('service_sup', 'admin'), (req, res) => ok(res, 'Daily reports fetched', state.dailyReports));
offlineHandler.post('/service-sup/daily-reports', authorizeRoles('service_sup', 'admin'), (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const body = req.body || {};
  const completedCount = state.bookings.filter((b) => ['completed', 'delivered'].includes(b.status)).length;
  const pendingCount = state.bookings.filter((b) => !['completed', 'delivered', 'cancelled'].includes(b.status)).length;
  const combinedNotes =
    body.supervisorNotes ||
    [body.highlights, body.adminActionRequired].filter(Boolean).join(' | ');
  const created = {
    _id: `dr-${Date.now()}`,
    reportCode: `DWR-2026-${String(state.dailyReports.length + 1).padStart(3, '0')}`,
    reportDate: body.reportDate || today,
    date: body.reportDate || today,
    shiftSlot: body.shiftSlot || 'Full Day (09:00–19:00)',
    hubScope: body.hubScope || 'All Assigned Hubs',
    slaHealth: ['on_track', 'attention_needed', 'critical'].includes(body.slaHealth)
      ? body.slaHealth
      : 'on_track',
    bottleneckTags: Array.isArray(body.bottleneckTags) ? body.bottleneckTags.slice(0, 10) : [],
    priorityGarage: body.priorityGarage || '',
    highlights: body.highlights || '',
    adminActionRequired: body.adminActionRequired || '',
    urgentAdminReview: Boolean(body.urgentAdminReview),
    nextShiftHandover: body.nextShiftHandover || '',
    status: 'submitted',
    supervisorNotes: combinedNotes,
    metrics: body.metrics || {
      totalBookings: state.bookings.length,
      completedCount,
      pendingCount,
      delayedCount: 1,
      queriesRaised: 1,
      queriesResolved: 1,
      qcApproved: completedCount,
      qcRework: 0,
      procurementVerified: 1,
      techniciansOnDuty: 5,
      completedRevenue: 5749,
      pendingRevenue: 6398,
    },
    pendingBreakdown: body.pendingBreakdown || [],
    submittedBy: { _id: req.user._id, name: req.user.name },
    createdAt: new Date().toISOString(),
  };
  state.dailyReports.unshift(created);
  return ok(res, 'Daily report submitted', created, 201);
});
offlineHandler.patch('/service-sup/daily-reports/:id/review', authorizeRoles('admin'), (req, res) => {
  const doc = (state.dailyReports || []).find((r) => String(r._id) === String(req.params.id));
  if (!doc) return fail(res, 'Daily report not found', 404);
  doc.status = 'reviewed_by_admin';
  doc.adminRemarks = String(req.body?.adminRemarks || '').trim().slice(0, 1000);
  doc.reviewedAt = new Date().toISOString();
  return ok(res, 'Daily report marked as reviewed', doc);
});
offlineHandler.get('/service-sup/revenue-summary', authorizeRoles('service_sup', 'admin'), (req, res) =>
  ok(res, 'Revenue summary fetched', {
    completedRevenue: 5749,
    pendingRevenue: 6398,
    totalRoyalty: 690,
    netFranchisePayable: 5059,
  })
);

// Store products & orders
offlineHandler.get('/store/products', authorizeRoles('admin', 'service_sup', 'franchise_owner'), (req, res) => {
  const list = ['admin', 'service_sup'].includes(req.user.role)
    ? state.storeProducts
    : state.storeProducts.filter((p) => p.isActive !== false);
  return ok(res, 'Store products fetched', list);
});
offlineHandler.post('/store/products', authorizeRoles('admin', 'service_sup'), (req, res) => {
  const created = { _id: `prod-${Date.now()}`, isActive: true, gstPercent: 18, minOrderQty: 1, ...req.body };
  state.storeProducts.unshift(created);
  emitRealtimeEvent({ event: 'inventory:updated', data: { scope: 'store', action: 'created', product: created }, roles: ['admin', 'service_sup', 'franchise_owner'] });
  return ok(res, 'Product added', created, 201);
});
offlineHandler.put('/store/products/:id', authorizeRoles('admin', 'service_sup'), (req, res) => {
  const p = state.storeProducts.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Product not found', 404);
  Object.assign(p, req.body);
  emitRealtimeEvent({ event: 'inventory:updated', data: { scope: 'store', action: 'updated', product: p }, roles: ['admin', 'service_sup', 'franchise_owner'] });
  return ok(res, 'Product updated', p);
});
offlineHandler.patch('/store/products/:id/stock', authorizeRoles('admin', 'service_sup'), (req, res) => {
  const p = state.storeProducts.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Product not found', 404);
  if (req.body.stockQty !== undefined) p.stockQty = Math.max(0, Number(req.body.stockQty));
  else p.stockQty = Math.max(0, Number(p.stockQty || 0) + Number(req.body.adjustment || 0));
  emitRealtimeEvent({ event: 'inventory:updated', data: { scope: 'store', action: 'stock', product: p }, roles: ['admin', 'service_sup', 'franchise_owner'] });
  return ok(res, 'Stock adjusted', p);
});
offlineHandler.get('/store/orders', authorizeRoles('admin', 'service_sup', 'franchise_owner'), (req, res) => {
  if (req.user.role === 'franchise_owner' && req.user.franchiseId) {
    const scoped = state.storeOrders.filter((o) => (o.franchiseId?._id || o.franchiseId) === req.user.franchiseId);
    return ok(res, 'Franchise store orders fetched', scoped);
  }
  return ok(res, 'Store orders fetched', state.storeOrders);
});
offlineHandler.post('/store/orders', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const body = req.body || {};
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) return fail(res, 'At least one item is required', 400);
  const cleanRef = String(body.paymentRef || '').trim().slice(0, 120);
  if (!cleanRef || cleanRef.length < 4) return fail(res, 'A valid payment reference is required', 400);
  const dup = state.storeOrders.find((o) => o.paymentRef && String(o.paymentRef).trim().toLowerCase() === cleanRef.toLowerCase());
  if (dup) {
    return fail(res, `Duplicate payment reference "${cleanRef}" already submitted for order ${dup.orderCode}`, 409);
  }

  let subtotal = 0;
  let gstAmount = 0;
  const items = [];
  for (const it of rawItems) {
    const qty = Math.floor(Number(it.qty ?? it.quantity ?? 0));
    if (!Number.isFinite(qty) || qty < 1) return fail(res, 'Each item quantity must be at least 1', 400);
    const prodId = it.productId || it._id;
    const prod = state.storeProducts.find((p) => p._id === prodId);
    if (!prod || prod.isActive === false) return fail(res, `Product ${it.name || ''} is unavailable`, 400);
    const moq = Math.max(1, Number(prod.minOrderQty || 1));
    if (qty < moq) return fail(res, `Minimum order quantity for ${prod.name} is ${moq}`, 400);
    if (qty > Number(prod.stockQty || 0)) return fail(res, `Insufficient stock for ${prod.name}. Available: ${prod.stockQty}`, 400);
    const unitPrice = Math.max(0, Number(prod.b2bPrice ?? prod.unitPrice ?? prod.price ?? 0));
    const gstRate = Number.isFinite(Number(prod.gstPercent)) ? Number(prod.gstPercent) : 18;
    const lineSub = unitPrice * qty;
    subtotal += lineSub;
    gstAmount += Math.round((lineSub * gstRate) / 100);
    items.push({ productId: prod._id, sku: prod.sku || '', name: prod.name, qty, unitPrice, price: unitPrice });
  }
  const deliveryCharge = subtotal > 0 && subtotal < 15000 ? 450 : 0;
  const totalAmount = subtotal + gstAmount + deliveryCharge;
  const franchiseObj = state.franchises.find((f) => f._id === req.user.franchiseId) || state.franchises[0];
  const created = {
    _id: `ord-${Date.now()}`,
    orderCode: `ORD-2026-${String(101 + state.storeOrders.length)}`,
    franchiseId: franchiseObj ? { _id: franchiseObj._id, garageName: franchiseObj.garageName, franchiseCode: franchiseObj.franchiseCode } : null,
    orderedBy: req.user._id,
    items,
    subtotal,
    gstAmount,
    deliveryCharge,
    totalAmount,
    paymentRef: cleanRef,
    paymentStatus: 'pending_verification',
    fulfillmentStatus: 'processing',
    status: 'pending_verification',
    createdAt: new Date().toISOString(),
  };
  state.storeOrders.unshift(created);
  pushOfflineNotification({
    targetRole: 'admin',
    title: `New Store Order (${created.orderCode})`,
    body: `${franchiseObj?.garageName || 'Franchise'} placed order worth ₹${totalAmount.toLocaleString('en-IN')} (Ref: ${cleanRef}).`,
    category: 'payment',
  });
  emitRealtimeEvent({
    event: 'order:created',
    data: { order: created, subtotal, gstAmount, deliveryCharge, totalAmount },
    userIds: [req.user._id],
    franchiseIds: franchiseObj ? [franchiseObj._id] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'Procurement order submitted to FIC Central Store', created, 201);
});
offlineHandler.patch('/store/orders/:id', authorizeRoles('admin', 'service_sup'), (req, res) => {
  const o = state.storeOrders.find((x) => x._id === req.params.id);
  if (!o) return fail(res, 'Order not found', 404);
  const allowed = new Set(['pending_verification', 'pending', 'processing', 'dispatched', 'delivered', 'cancelled', 'rejected']);
  const nextStatus = req.body?.status ? String(req.body.status).trim().toLowerCase() : '';
  if (nextStatus && !allowed.has(nextStatus)) return fail(res, 'Invalid order status', 400);
  const prevStatus = o.status;
  Object.assign(o, req.body, nextStatus ? { status: nextStatus } : {});
  o.updatedAt = new Date().toISOString();
  const frId = o.franchiseId?._id || o.franchiseId;

  if (['pending_verification', 'pending'].includes(prevStatus) && ['processing', 'dispatched'].includes(nextStatus)) {
    o.paymentStatus = 'verified';
    (o.items || []).forEach((it) => {
      const prod = state.storeProducts.find((p) => p._id === it.productId);
      if (prod) {
        prod.stockQty = Math.max(0, Number(prod.stockQty || 0) - Number(it.qty || 0));
        emitRealtimeEvent({ event: 'inventory:updated', data: { scope: 'store', action: 'stock', product: prod }, roles: ['admin', 'service_sup', 'franchise_owner'] });
      }
    });
    emitRealtimeEvent({
      event: 'payment:completed',
      data: { kind: 'store_order', orderId: o._id, orderCode: o.orderCode, amount: o.totalAmount, paymentRef: o.paymentRef },
      userIds: o.orderedBy ? [o.orderedBy] : [],
      franchiseIds: frId ? [frId] : [],
      roles: ['admin', 'service_sup'],
    });
  }
  pushOfflineNotification({
    targetRole: 'franchise_owner',
    title: `Store Order ${o.orderCode} ${String(o.status || '').replace(/_/g, ' ')}`,
    body: `Your parts store order ${o.orderCode} is now ${String(o.status || '').replace(/_/g, ' ')}.`,
    category: 'order',
  });
  emitRealtimeEvent({
    event: 'order:updated',
    data: o,
    userIds: o.orderedBy ? [o.orderedBy] : [],
    franchiseIds: frId ? [frId] : [],
    roles: ['admin', 'service_sup'],
  });
  return ok(res, 'Order updated', o);
});

// ================= NOTIFICATIONS WORKFLOW (OFFLINE DEMO) =================
const offlineNotificationPrefs = new Map();
const offlineDeviceTokens = new Map();

const OFFLINE_DEFAULT_PREFS = {
  pushEnabled: true,
  inAppEnabled: true,
  soundEnabled: true,
  quietHoursStart: '',
  quietHoursEnd: '',
  categories: {
    booking: true,
    service: true,
    emergency: true,
    payment: true,
    payout: true,
    insurance: true,
    referral: true,
    membership: true,
    store: true,
    approval: true,
    kyc: true,
    report: true,
    security: true,
    system: true,
    notice: true,
  },
};

function notifMatchesRole(targetRole, userRole) {
  if (!targetRole) return false;
  if (targetRole === 'all') return true;
  if (targetRole === userRole) return true;
  if (targetRole === 'all_supervisors' && (userRole === 'service_sup' || userRole === 'insurance_sup')) return true;
  return false;
}

function getVisibleOfflineNotifications(userId, role) {
  return (state.notifications || [])
    .filter((n) => {
      if ((n.dismissedBy || []).includes(userId)) return false;
      if (n.userId) return String(n.userId) === userId;
      return notifMatchesRole(n.targetRole, role);
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((n) => ({
      ...n,
      isRead: (n.readBy || []).includes(userId),
    }));
}

function emitOfflineReadSync(userId) {
  const unreadCount = getVisibleOfflineNotifications(userId, '').filter((n) => !n.isRead).length;
  emitRealtimeEvent({
    event: 'notification:updated',
    data: { unreadCount, userId },
    userIds: [userId],
  });
  return unreadCount;
}

offlineHandler.get(
  '/notifications/unread-count',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = getOfflineUserId(req.user);
    const items = getVisibleOfflineNotifications(userId, req.user.role);
    const unreadCount = items.filter((n) => !n.isRead).length;
    return ok(res, 'Unread notification count fetched', { unreadCount });
  }
);

offlineHandler.get(
  '/notifications/preferences',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = getOfflineUserId(req.user);
    const prefs = offlineNotificationPrefs.get(userId) || OFFLINE_DEFAULT_PREFS;
    return ok(res, 'Notification preferences fetched', prefs);
  }
);

offlineHandler.put(
  '/notifications/preferences',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = getOfflineUserId(req.user);
    const current = offlineNotificationPrefs.get(userId) || { ...OFFLINE_DEFAULT_PREFS, categories: { ...OFFLINE_DEFAULT_PREFS.categories } };
    const body = req.body || {};
    const next = {
      pushEnabled: body.pushEnabled !== undefined ? Boolean(body.pushEnabled) : current.pushEnabled,
      inAppEnabled: body.inAppEnabled !== undefined ? Boolean(body.inAppEnabled) : current.inAppEnabled,
      soundEnabled: body.soundEnabled !== undefined ? Boolean(body.soundEnabled) : current.soundEnabled,
      quietHoursStart: typeof body.quietHoursStart === 'string' ? body.quietHoursStart.slice(0, 5) : current.quietHoursStart,
      quietHoursEnd: typeof body.quietHoursEnd === 'string' ? body.quietHoursEnd.slice(0, 5) : current.quietHoursEnd,
      categories: { ...current.categories },
    };
    if (body.categories && typeof body.categories === 'object') {
      for (const [k, v] of Object.entries(body.categories)) {
        if (k in next.categories) next.categories[k] = Boolean(v);
      }
    }
    offlineNotificationPrefs.set(userId, next);
    return ok(res, 'Notification preferences updated', next);
  }
);

offlineHandler.post(
  '/notifications/device-token',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = getOfflineUserId(req.user);
    const token = String(req.body?.token || '').trim();
    if (!token || token.length < 8) {
      return fail(res, 'Valid device token is required', 400);
    }
    const existing = offlineDeviceTokens.get(userId) || [];
    const filtered = existing.filter((d) => d.token !== token);
    filtered.push({
      token,
      platform: String(req.body?.platform || 'android').slice(0, 20),
      appId: String(req.body?.appId || '').slice(0, 80),
      updatedAt: new Date().toISOString(),
    });
    offlineDeviceTokens.set(userId, filtered);
    return ok(res, 'Device token registered', { count: filtered.length, registered: true });
  }
);

offlineHandler.delete(
  '/notifications/device-token',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = getOfflineUserId(req.user);
    const token = String(req.body?.token || req.query?.token || '').trim();
    if (token) {
      const existing = offlineDeviceTokens.get(userId) || [];
      offlineDeviceTokens.set(userId, existing.filter((d) => d.token !== token));
    } else {
      offlineDeviceTokens.delete(userId);
    }
    return ok(res, 'Device token removed', { removed: true });
  }
);

offlineHandler.post(
  '/notifications/test-push',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = getOfflineUserId(req.user);
    const role = req.user.role;
    const notif = {
      _id: `notif-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      userId,
      targetRole: null,
      senderName: 'FIC Notification Test',
      senderRole: 'system',
      category: 'system',
      subCategory: 'test_push',
      priority: 'high',
      isCritical: false,
      title: 'Notification Check Successful',
      body: 'Live notifications are connected and delivering to your active session.',
      actionPath: role === 'customer' ? '/account' : '/',
      mobileScreen: 'Notifications',
      eventKey: 'system.test_push',
      readBy: [],
      dismissedBy: [],
      createdAt: new Date().toISOString(),
    };
    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift(notif);
    emitRealtimeEvent({
      event: 'notification:created',
      data: notif,
      userIds: [userId],
    });
    return ok(res, 'Test notification dispatched', {
      notification: { ...notif, isRead: false },
      pushConfigured: isPushConfigured(),
    });
  }
);

offlineHandler.get('/notifications/push-status', authorizeRoles('admin'), async (req, res) => {
  try {
    const diag = await verifyFcmConnection();
    return ok(res, diag.fcmApiReachable ? 'Firebase push verified' : (diag.error || 'Firebase push check incomplete'), {
      ...diag,
      expectedMobileProjectId: 'cccp-3fb18',
      projectMatchesMobileApps: diag.projectId ? diag.projectId === 'cccp-3fb18' : false,
      registeredDeviceUsers: null,
      registeredTokens: null,
      devicesByRole: [],
      dbConnected: false,
    });
  } catch (err) {
    return fail(res, err.message || 'Could not verify push status', 500);
  }
});

offlineHandler.get(
  '/notifications',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = getOfflineUserId(req.user);
    const role = req.user.role;
    const categoryFilter = String(req.query?.category || '').trim().toLowerCase();
    const unreadOnly = String(req.query?.unreadOnly || '').toLowerCase() === 'true';
    const limit = Math.max(1, Math.min(200, Number(req.query?.limit) || 100));
    const allItems = getVisibleOfflineNotifications(userId, role);
    const unreadCount = allItems.filter((n) => !n.isRead).length;
    const items = allItems
      .filter((n) => {
        if (categoryFilter && categoryFilter !== 'all' && String(n.category || '').toLowerCase() !== categoryFilter) {
          return false;
        }
        if (unreadOnly && n.isRead) return false;
        return true;
      })
      .slice(0, limit);
    return ok(res, 'Notifications fetched', {
      items,
      unreadCount,
      pushConfigured: isPushConfigured(),
    });
  }
);

offlineHandler.post(
  '/notifications',
  authorizeRoles('admin', 'service_sup', 'insurance_sup'),
  (req, res) => {
    const {
      title = '',
      body = '',
      targetRole = 'all_supervisors',
      userId = null,
      priority = 'normal',
      category = 'notice',
      actionPath = '',
    } = req.body || {};
    const cleanTitle = String(title).trim().slice(0, 120);
    const cleanBody = String(body).trim().slice(0, 500);
    if (cleanTitle.length < 3 || cleanBody.length < 3) {
      return fail(res, 'Please enter both a short title and a message.', 400);
    }
    const uid = getOfflineUserId(req.user);
    const cleanUserId = userId ? String(userId).trim() : null;
    const created = {
      _id: `notif-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      userId: cleanUserId,
      targetRole: cleanUserId ? null : targetRole,
      senderName: req.user.name || 'Supervisor',
      senderRole: req.user.role,
      category,
      priority,
      isCritical: priority === 'urgent',
      title: cleanTitle,
      body: cleanBody,
      actionPath: String(actionPath || '').trim().slice(0, 160),
      readBy: cleanUserId ? [] : [uid],
      dismissedBy: [],
      createdAt: new Date().toISOString(),
    };
    state.notifications.unshift(created);
    if (cleanUserId) {
      emitRealtimeEvent({ event: 'notification:created', data: created, userIds: [cleanUserId] });
    } else {
      const targetRoles =
        targetRole === 'all'
          ? ['admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer']
          : targetRole === 'all_supervisors'
          ? ['service_sup', 'insurance_sup']
          : [targetRole];
      emitRealtimeEvent({ event: 'notification:created', data: created, roles: targetRoles });
    }
    return ok(res, 'Notification sent successfully', created, 201);
  }
);

offlineHandler.patch(
  '/notifications/read-all',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = getOfflineUserId(req.user);
    const role = req.user.role;
    for (const n of state.notifications || []) {
      const visible = n.userId ? String(n.userId) === userId : notifMatchesRole(n.targetRole, role);
      if (visible) {
        if (!Array.isArray(n.readBy)) n.readBy = [];
        if (!n.readBy.includes(userId)) n.readBy.push(userId);
      }
    }
    emitRealtimeEvent({
      event: 'notification:updated',
      data: { unreadCount: 0, userId },
      userIds: [userId],
    });
    return ok(res, 'All notifications marked as read', { updated: true, unreadCount: 0 });
  }
);

offlineHandler.patch(
  '/notifications/:id/read',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = getOfflineUserId(req.user);
    const role = req.user.role;
    const n = (state.notifications || []).find((x) => x._id === req.params.id);
    if (!n) return fail(res, 'Notification not found', 404);
    const allowed = n.userId ? String(n.userId) === userId : notifMatchesRole(n.targetRole, role);
    if (!allowed) return fail(res, 'Access denied', 403);
    if (!Array.isArray(n.readBy)) n.readBy = [];
    if (!n.readBy.includes(userId)) n.readBy.push(userId);
    const unreadCount = getVisibleOfflineNotifications(userId, role).filter((x) => !x.isRead).length;
    emitRealtimeEvent({
      event: 'notification:updated',
      data: { _id: n._id, isRead: true, unreadCount, userId },
      userIds: [userId],
    });
    return ok(res, 'Notification marked as read', { _id: n._id, isRead: true, unreadCount });
  }
);

offlineHandler.delete(
  '/notifications/:id',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = getOfflineUserId(req.user);
    const role = req.user.role;
    const n = (state.notifications || []).find((x) => x._id === req.params.id);
    if (!n) return fail(res, 'Notification not found', 404);
    const allowed = n.userId ? String(n.userId) === userId : notifMatchesRole(n.targetRole, role);
    if (!allowed) return fail(res, 'Access denied', 403);
    if (!Array.isArray(n.dismissedBy)) n.dismissedBy = [];
    if (!n.dismissedBy.includes(userId)) n.dismissedBy.push(userId);
    const unreadCount = getVisibleOfflineNotifications(userId, role).filter((x) => !x.isRead).length;
    emitRealtimeEvent({
      event: 'notification:updated',
      data: { _id: n._id, dismissed: true, unreadCount, userId },
      userIds: [userId],
    });
    return ok(res, 'Notification dismissed', { _id: req.params.id, dismissed: true, unreadCount });
  }
);

// Return 404 JSON for unmatched API routes when MongoDB is offline
offlineHandler.use((req, res) => {
  return fail(res, 'API endpoint not found', 404);
});

export function addOfflineFranchise(owner, franchise) {
  state.franchises.unshift({
    ...franchise,
    ownerId: {
      _id: owner._id,
      name: owner.name,
      phone: owner.phone,
      email: owner.email,
    },
  });
}

export function getOfflineFranchiseById(franchiseId) {
  return state.franchises.find((x) => x._id === franchiseId) || null;
}

export function addOfflineCustomer(customerRecord) {
  state.customers.unshift({
    ...customerRecord,
    isActive: customerRecord.isActive !== false,
    accountStatus: customerRecord.accountStatus || 'active',
    createdAt: customerRecord.createdAt || new Date().toISOString(),
  });
}

export function getOfflineStaffByIdentifier(identifier) {
  const clean = String(identifier || '').trim();
  const lower = clean.toLowerCase();
  if (!clean) return null;
  const match = state.staff.find(
    (s) => (s.email && s.email.toLowerCase() === lower) || (s.phone && s.phone === clean)
  );
  if (!match) return null;
  return {
    ...match,
    franchiseId: match.franchiseId?._id || match.franchiseId || null,
  };
}

export function getOfflineUserAccountStatus({ id, email, phone } = {}) {
  const emailLow = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';

  const matchRecord = (u) =>
    (id && u._id === id) ||
    (emailLow && u.email && u.email.toLowerCase() === emailLow) ||
    (cleanPhone && u.phone === cleanPhone);

  const staffMatch = state.staff.find(matchRecord);
  if (staffMatch) {
    return {
      isActive: staffMatch.isActive !== false,
      accountStatus: staffMatch.accountStatus || (staffMatch.isActive === false ? 'suspended' : 'active'),
      statusReason: staffMatch.statusReason || '',
    };
  }
  const custMatch = state.customers.find(matchRecord);
  if (custMatch) {
    return {
      isActive: custMatch.isActive !== false,
      accountStatus: custMatch.accountStatus || (custMatch.isActive === false ? 'suspended' : 'active'),
      statusReason: custMatch.statusReason || '',
    };
  }
  const frMatch = state.franchises.find((f) => {
    const o = f.ownerId;
    if (!o || typeof o !== 'object') return false;
    return matchRecord(o);
  });
  if (frMatch) {
    const o = frMatch.ownerId;
    const status =
      frMatch.kycStatus === 'dismissed' || o.accountStatus === 'dismissed'
        ? 'dismissed'
        : frMatch.kycStatus === 'suspended' || o.accountStatus === 'suspended'
        ? 'suspended'
        : 'active';
    return {
      isActive: status === 'active',
      accountStatus: status,
      statusReason: o.statusReason || frMatch.rejectionReason || '',
    };
  }
  return { isActive: true, accountStatus: 'active', statusReason: '' };
}

registerOfflineStatusResolver(getOfflineUserAccountStatus);

export function offlineDemoMiddleware(req, res, next) {
  if (mongoose.connection.readyState === 1) return next();
  if (req.path === '/health' || req.path.startsWith('/auth')) return next();
  return offlineHandler(req, res, next);
}
