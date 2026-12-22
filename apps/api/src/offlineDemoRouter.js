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

const router = express.Router();

// In-memory demo store used ONLY when MongoDB is offline (readyState !== 1)
const state = {
  settlementHoldDays: 3,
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
      _id: 'notif-04',
      targetRole: 'service_sup',
      senderName: 'Rajeshwari Nair',
      senderRole: 'admin',
      category: 'notice',
      priority: 'high',
      title: 'Complete Evening Photo Checks by 7 PM',
      body: 'Please verify all pending workshop completion photos before closing today’s shift.',
      actionPath: '/service-sup/qc',
      readBy: [],
      dismissedBy: [],
      createdAt: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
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

offlineHandler.get('/public/franchises-by-pincode', (req, res) => {
  const pincode = String(req.query.pincode || '').trim();
  const mode = String(req.query.mode || '').trim();
  const verified = state.franchises.filter((f) => f.kycStatus === 'verified');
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
  const customerName = String(body.customerName || '').trim();
  const customerPhone = String(body.customerPhone || body.phone || '').trim();
  const vehicleModel = String(body.vehicleModel || '').trim();
  const locationText = String(body.locationText || body.location || '').trim();
  const pincode = String(body.pincode || '').replace(/\D/g, '').slice(0, 6);
  if (!customerName || !customerPhone || !vehicleModel || !locationText) {
    return fail(res, 'Name, phone, vehicle model, and location are required');
  }
  const matchedFranchise =
    state.franchises.find(
      (f) => f.kycStatus === 'verified' && (f.pincode === pincode || (f.approvedPincodes || []).includes(pincode))
    ) || state.franchises.find((f) => f.kycStatus === 'verified') || state.franchises[0];

  const created = {
    _id: `sos-${Date.now()}`,
    ticketCode: `SOS-2026-${String(101 + state.emergencyBookings.length).padStart(3, '0')}`,
    customerId: body.customerId || null,
    customerName,
    customerPhone,
    vehicleModel,
    vehicleRegNo: String(body.vehicleRegNo || body.vehicleReg || '').trim().toUpperCase(),
    issueType: String(body.issueType || 'Engine Breakdown'),
    locationText,
    pincode,
    notes: String(body.notes || '').trim(),
    franchiseId: matchedFranchise
      ? { _id: matchedFranchise._id, garageName: matchedFranchise.garageName, franchiseCode: matchedFranchise.franchiseCode }
      : null,
    assignedTechId: null,
    assignedTechName: '',
    etaMinutes: 25,
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.emergencyBookings.unshift(created);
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

// Franchises
offlineHandler.get('/admin/franchises', authorizeRoles('admin'), (req, res) => ok(res, 'Franchises fetched', state.franchises));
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
  if (req.user.role === 'franchise_owner' && req.user.franchiseId) {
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
  const list = state.vehicles.filter((v) => v.ownerId === req.user._id || (req.user.role === 'customer' && req.user._id === 'demo-customer' && v.ownerId === 'demo-customer'));
  return ok(res, 'Vehicles fetched', list);
});
offlineHandler.post('/vehicles', (req, res) => {
  const body = req.body || {};
  const registrationNumber = String(body.registrationNumber || body.regNo || '').trim().toUpperCase();
  const make = String(body.make || body.brand || '').trim();
  const model = String(body.model || '').trim();
  if (!registrationNumber || !model) return fail(res, 'Vehicle registration number and model are required');
  const created = {
    _id: `veh-${Date.now()}`,
    ownerId: req.user._id,
    registrationNumber,
    make: make || 'Car',
    model,
    year: Number(body.year) || new Date().getFullYear(),
    fuelType: String(body.fuelType || 'Petrol'),
    transmission: String(body.transmission || 'Manual'),
    color: String(body.color || '').trim(),
    createdAt: new Date().toISOString(),
  };
  state.vehicles.unshift(created);
  return ok(res, 'Vehicle added to My Garage', created, 201);
});

// Bookings & full cross-portal lifecycle
offlineHandler.get('/bookings', (req, res) => {
  let list = state.bookings;
  if (req.user.role === 'customer') {
    list = state.bookings.filter(
      (b) => (b.customerId?._id || b.customerId) === req.user._id || b.customerPhone === req.user.phone
    );
  } else if (req.user.role === 'franchise_owner' && req.user.franchiseId) {
    list = state.bookings.filter((b) => (b.franchiseId?._id || b.franchiseId) === req.user.franchiseId);
  } else if (req.user.role === 'technician') {
    list = state.bookings.filter((b) => (b.assignedTechId?._id || b.assignedTechId) === req.user._id);
  }
  const ids = new Set(list.map((b) => b._id));
  const estimates = state.estimates.filter((e) => ids.has(e.bookingId));
  return ok(res, 'Bookings fetched', { bookings: list, estimates });
});

offlineHandler.post('/bookings', authorizeRoles('customer'), (req, res) => {
  const body = req.body || {};
  const service = state.catalog.find((c) => c._id === body.serviceId) || state.catalog.find((c) => c.name === body.serviceName) || state.catalog[0];
  const franchise =
    state.franchises.find((f) => f._id === body.franchiseId && f.kycStatus === 'verified') ||
    state.franchises.find((f) => f.kycStatus === 'verified' && (f.pincode === body.servicePincode || (f.approvedPincodes || []).includes(body.servicePincode))) ||
    state.franchises.find((f) => f.kycStatus === 'verified') ||
    state.franchises[0];
  const vehicle = state.vehicles.find((v) => v._id === body.vehicleId);
  const price = Number(body.price || service?.basePrice || 1999);

  const created = {
    _id: `bk-${Date.now()}`,
    bookingCode: `BK-2026-${String(1045 + state.bookings.length)}`,
    customerId: { _id: req.user._id, name: req.user.name, phone: req.user.phone, email: req.user.email },
    customerName: req.user.name,
    customerPhone: req.user.phone,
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
    scheduledSlot: String(body.timeSlot || body.scheduledSlot || '10:00 AM - 12:00 PM'),
    slaDeadline: new Date(Date.now() + 3600000 * 6).toISOString(),
    status: 'confirmed',
    slaStatus: 'on_track',
    price,
    totalAmount: price,
    franchiseId: franchise
      ? { _id: franchise._id, garageName: franchise.garageName, franchiseCode: franchise.franchiseCode, pincode: franchise.pincode, address: franchise.address }
      : null,
    assignedTechId: null,
    notes: String(body.notes || '').trim(),
    qcPhotos: { before: [], after: [] },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.bookings.unshift(created);
  return ok(res, 'Service booking confirmed & locked to selected workshop', created, 201);
});

offlineHandler.patch('/bookings/:id/assign', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  if (req.user.role === 'franchise_owner' && req.user.franchiseId && (b.franchiseId?._id || b.franchiseId) !== req.user.franchiseId) {
    return fail(res, 'Forbidden: Booking belongs to another franchise', 403);
  }
  const tech = state.staff.find((s) => s._id === req.body?.technicianId) || {
    _id: req.body?.technicianId || 'demo-tech',
    name: req.body?.technicianName || 'Rajesh Kumar',
    phone: '9000000006',
  };
  b.assignedTechId = { _id: tech._id, name: tech.name, phone: tech.phone || '9000000006' };
  b.status = 'assigned';
  b.updatedAt = new Date().toISOString();
  return ok(res, `Technician ${tech.name} assigned`, b);
});

offlineHandler.patch('/bookings/:id/start', authorizeRoles('technician'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  b.status = 'in_progress';
  b.startedAt = new Date().toISOString();
  b.updatedAt = new Date().toISOString();
  return ok(res, 'Service job started', b);
});

offlineHandler.post('/bookings/:id/estimates', authorizeRoles('technician'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
  if (rawItems.length === 0) return fail(res, 'At least one extra-work item is required');
  const items = rawItems.map((it) => ({
    name: String(it.name || 'Additional Part / Service').trim(),
    price: Math.max(0, Number(it.price || 0)),
    qty: Math.max(1, Number(it.qty || 1)),
  }));
  const totalAmount = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const created = {
    _id: `est-${Date.now()}`,
    bookingId: b._id,
    technicianId: req.user._id,
    technicianName: req.user.name,
    items,
    totalAmount,
    notes: String(req.body?.notes || '').trim(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  state.estimates.unshift(created);
  return ok(res, 'Extra-work estimate sent to customer for approval', created, 201);
});

offlineHandler.patch('/bookings/:id/estimates/:estId/decision', authorizeRoles('customer'), (req, res) => {
  const est = state.estimates.find((e) => e._id === req.params.estId && e.bookingId === req.params.id);
  if (!est) return fail(res, 'Estimate not found', 404);
  const decision = req.body?.decision === 'approved' ? 'approved' : 'rejected';
  est.status = decision;
  est.decidedAt = new Date().toISOString();
  if (decision === 'approved') {
    const b = state.bookings.find((x) => x._id === req.params.id);
    if (b) {
      b.totalAmount = Number(b.totalAmount || b.price || 0) + Number(est.totalAmount || 0);
      b.updatedAt = new Date().toISOString();
    }
  }
  return ok(res, `Estimate ${decision}`, est);
});

offlineHandler.patch('/bookings/:id/submit-qc', authorizeRoles('technician'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  b.status = 'qc_pending';
  b.qcNotes = String(req.body?.notes || req.body?.qcNotes || 'All checklist items verified.').trim();
  if (Array.isArray(req.body?.afterPhotos)) {
    b.qcPhotos = { ...(b.qcPhotos || {}), after: req.body.afterPhotos };
  }
  b.updatedAt = new Date().toISOString();
  return ok(res, 'Submitted to Service Supervisor for QC sign-off', b);
});

offlineHandler.patch('/bookings/:id/delay-update', authorizeRoles('service_sup', 'admin', 'franchise_owner'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  Object.assign(b, req.body, { slaStatus: 'delayed', updatedAt: new Date().toISOString() });
  return ok(res, 'Delay update saved', b);
});

offlineHandler.patch('/bookings/:id/qc-review', authorizeRoles('service_sup', 'admin'), (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  b.status = req.body.approved === false || req.body.decision === 'reject' ? 'rework_required' : 'completed';
  b.qcRemarks = String(req.body?.remarks || '').trim();
  b.serviceSupRemarks = b.qcRemarks;
  b.updatedAt = new Date().toISOString();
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
  return ok(res, 'Vehicle delivered & royalty settlement recorded', b);
});

// Emergency Roadside Bookings (Protected GET + PATCH)
offlineHandler.get('/emergency-bookings', (req, res) => {
  let list = state.emergencyBookings;
  if (req.user.role === 'franchise_owner' && req.user.franchiseId) {
    list = state.emergencyBookings.filter((e) => !e.franchiseId || (e.franchiseId?._id || e.franchiseId) === req.user.franchiseId);
  } else if (req.user.role === 'customer') {
    list = state.emergencyBookings.filter((e) => e.customerId === req.user._id || e.customerPhone === req.user.phone);
  }
  return ok(res, 'Emergency bookings fetched', list);
});

offlineHandler.patch('/emergency-bookings/:id/status', authorizeRoles('franchise_owner', 'service_sup', 'admin'), (req, res) => {
  const t = state.emergencyBookings.find((x) => x._id === req.params.id);
  if (!t) return fail(res, 'Emergency ticket not found', 404);
  const { status, assignedTechName, etaMinutes } = req.body || {};
  if (status) t.status = status;
  if (typeof assignedTechName === 'string' && assignedTechName.trim()) t.assignedTechName = assignedTechName.trim();
  if (etaMinutes !== undefined && !Number.isNaN(Number(etaMinutes))) t.etaMinutes = Number(etaMinutes);
  t.updatedAt = new Date().toISOString();
  return ok(res, 'Emergency ticket updated', t);
});

// Franchise Owner dedicated endpoints
offlineHandler.get('/franchise/dashboard', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const fId = req.user.franchiseId;
  const franchise = fId ? state.franchises.find((f) => f._id === fId) : state.franchises[0];
  const bookings = fId ? state.bookings.filter((b) => (b.franchiseId?._id || b.franchiseId) === fId) : state.bookings;
  const staff = fId ? state.staff.filter((s) => (s.franchiseId?._id || s.franchiseId) === fId) : state.staff;
  const inventory = fId ? state.franchiseInventory.filter((i) => i.franchiseId === fId) : state.franchiseInventory;
  return ok(res, 'Franchise dashboard loaded', { franchise, bookings, staff, inventory });
});

offlineHandler.get('/franchise/inventory', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const fId = req.user.franchiseId;
  const items = fId ? state.franchiseInventory.filter((i) => i.franchiseId === fId) : state.franchiseInventory;
  return ok(res, 'Inventory fetched', items);
});

offlineHandler.post('/franchise/inventory', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const body = req.body || {};
  const productName = String(body.productName || body.name || '').trim();
  if (!productName) return fail(res, 'Product name is required');
  const created = {
    _id: `inv-${Date.now()}`,
    franchiseId: req.user.franchiseId || 'fr-01',
    productName,
    category: String(body.category || 'Consumables'),
    quantity: Math.max(0, Number(body.quantity ?? body.stock ?? 0)),
    unit: String(body.unit || 'pcs'),
    purchasePrice: Math.max(0, Number(body.purchasePrice ?? body.price ?? 0)),
    supplier: String(body.supplier || 'FIC Central Supply'),
    minStock: Math.max(0, Number(body.minStock ?? 5)),
    updatedAt: new Date().toISOString(),
  };
  state.franchiseInventory.unshift(created);
  return ok(res, 'Inventory item added', created, 201);
});

offlineHandler.patch('/franchise/inventory/:id', authorizeRoles('franchise_owner', 'admin'), (req, res) => {
  const item = state.franchiseInventory.find((i) => i._id === req.params.id);
  if (!item) return fail(res, 'Inventory item not found', 404);
  item.quantity = Math.max(0, Number(item.quantity || 0) + Number(req.body?.delta || 0));
  item.updatedAt = new Date().toISOString();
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
  let list = state.insuranceLeads;
  if (req.user.role === 'technician') {
    list = state.insuranceLeads.filter((l) => (l.referredByTechId?._id || l.referredByTechId) === req.user._id);
  } else if (req.user.role === 'customer') {
    list = state.insuranceLeads.filter((l) => offlineCustomerOwnsLead(req.user, l));
  }
  return ok(res, 'Insurance leads fetched', list.map(serializeLeadForClient));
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
  return ok(
    res,
    isTech
      ? `Insurance referral logged (locked reward: ₹${lockedReward} upon policy issuance)`
      : 'Insurance request submitted to Insurance Supervisor',
    serializeLeadForClient(created),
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
  return ok(res, 'Insurance lead updated', serializeLeadForClient(lead));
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

  return ok(res, 'Insurance payment completed successfully', serializeLeadForClient(lead));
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

  return ok(res, 'Car insurance document uploaded and shared with customer', serializeLeadForClient(lead));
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
offlineHandler.get('/service-sup/revenue-summary', authorizeRoles('service_sup', 'admin'), (req, res) =>
  ok(res, 'Revenue summary fetched', {
    completedRevenue: 5749,
    pendingRevenue: 6398,
    totalRoyalty: 690,
    netFranchisePayable: 5059,
  })
);

// Store products & orders
offlineHandler.get('/store/products', authorizeRoles('admin', 'service_sup', 'franchise_owner'), (req, res) => ok(res, 'Store products fetched', state.storeProducts));
offlineHandler.post('/store/products', authorizeRoles('admin', 'service_sup'), (req, res) => {
  const created = { _id: `prod-${Date.now()}`, isActive: true, ...req.body };
  state.storeProducts.unshift(created);
  return ok(res, 'Product added', created, 201);
});
offlineHandler.put('/store/products/:id', authorizeRoles('admin', 'service_sup'), (req, res) => {
  const p = state.storeProducts.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Product not found', 404);
  Object.assign(p, req.body);
  return ok(res, 'Product updated', p);
});
offlineHandler.patch('/store/products/:id/stock', authorizeRoles('admin', 'service_sup'), (req, res) => {
  const p = state.storeProducts.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Product not found', 404);
  p.stockQty = Math.max(0, Number(p.stockQty || 0) + Number(req.body.adjustment || 0));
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
  if (rawItems.length === 0) return fail(res, 'At least one item is required');
  const franchiseObj = state.franchises.find((f) => f._id === req.user.franchiseId) || state.franchises[0];
  const items = rawItems.map((it) => ({
    productId: it.productId || it._id,
    name: String(it.name || 'Supply Item'),
    qty: Math.max(1, Number(it.qty || 1)),
    price: Math.max(0, Number(it.price || 0)),
  }));
  const totalAmount = items.reduce((sum, it) => sum + it.qty * it.price, 0);
  const created = {
    _id: `ord-${Date.now()}`,
    orderCode: `ORD-2026-${String(101 + state.storeOrders.length)}`,
    franchiseId: franchiseObj ? { _id: franchiseObj._id, garageName: franchiseObj.garageName, franchiseCode: franchiseObj.franchiseCode } : null,
    items,
    totalAmount,
    paymentStatus: 'pending_verification',
    fulfillmentStatus: 'processing',
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  state.storeOrders.unshift(created);
  return ok(res, 'Procurement order submitted to FIC Central Store', created, 201);
});
offlineHandler.patch('/store/orders/:id', authorizeRoles('admin', 'service_sup'), (req, res) => {
  const o = state.storeOrders.find((x) => x._id === req.params.id);
  if (!o) return fail(res, 'Order not found', 404);
  Object.assign(o, req.body);
  return ok(res, 'Order updated', o);
});

// ================= NOTIFICATIONS WORKFLOW (OFFLINE DEMO) =================
function notifMatchesRole(targetRole, userRole) {
  if (!targetRole || targetRole === 'all') return true;
  if (targetRole === userRole) return true;
  if (targetRole === 'all_supervisors' && (userRole === 'service_sup' || userRole === 'insurance_sup')) return true;
  return false;
}

const offlineNotifPrefs = new Map();
const offlinePushTokens = new Map();
const OFFLINE_NOTIF_CATEGORIES = ['alert', 'approval', 'service', 'insurance', 'payout', 'notice'];

function getOfflineNotifPrefs(userKey) {
  return (
    offlineNotifPrefs.get(userKey) || {
      pushEnabled: true,
      categories: {
        alert: true,
        approval: true,
        service: true,
        insurance: true,
        payout: true,
        notice: true,
      },
    }
  );
}

offlineHandler.get(
  '/notifications',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = String(req.user.id || req.user.role);
    const role = req.user.role;
    const includeAll = req.query?.includeAll === 'true';
    const preferences = getOfflineNotifPrefs(userId);
    const allItems = (state.notifications || [])
      .filter((n) => notifMatchesRole(n.targetRole, role) && !(n.dismissedBy || []).includes(userId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((n) => ({
        ...n,
        isRead: (n.readBy || []).includes(userId),
      }));
    const items = includeAll
      ? allItems
      : allItems.filter((n) => {
          const cat = OFFLINE_NOTIF_CATEGORIES.includes(n.category) ? n.category : 'notice';
          return preferences.categories[cat] !== false;
        });
    const unreadCount = items.filter((n) => !n.isRead).length;
    return ok(res, 'Notifications fetched', {
      items,
      unreadCount,
      totalCount: allItems.length,
      preferences,
      pushConfigured: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON),
      registeredDeviceCount: (offlinePushTokens.get(userId) || []).length,
      backendSource: 'demo_memory',
    });
  }
);

offlineHandler.get(
  '/notifications/preferences',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = String(req.user.id || req.user.role);
    return ok(res, 'Notification preferences fetched', {
      preferences: getOfflineNotifPrefs(userId),
      pushConfigured: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON),
      registeredDeviceCount: (offlinePushTokens.get(userId) || []).length,
      categories: OFFLINE_NOTIF_CATEGORIES,
    });
  }
);

offlineHandler.patch(
  '/notifications/preferences',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = String(req.user.id || req.user.role);
    const current = getOfflineNotifPrefs(userId);
    const next = {
      pushEnabled: typeof req.body?.pushEnabled === 'boolean' ? req.body.pushEnabled : current.pushEnabled,
      categories: { ...current.categories },
    };
    if (req.body?.categories && typeof req.body.categories === 'object') {
      for (const cat of OFFLINE_NOTIF_CATEGORIES) {
        if (typeof req.body.categories[cat] === 'boolean') {
          next.categories[cat] = req.body.categories[cat];
        }
      }
    }
    offlineNotifPrefs.set(userId, next);
    return ok(res, 'Notification preferences saved', {
      preferences: next,
      pushConfigured: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON),
      registeredDeviceCount: (offlinePushTokens.get(userId) || []).length,
    });
  }
);

offlineHandler.post(
  '/notifications/device-token',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = String(req.user.id || req.user.role);
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (token.length < 10) return fail(res, 'A valid device push token is required.', 400);
    const list = (offlinePushTokens.get(userId) || []).filter((t) => t !== token);
    list.unshift(token);
    offlinePushTokens.set(userId, list.slice(0, 5));
    return ok(res, 'Push device registered', {
      registeredDeviceCount: list.slice(0, 5).length,
      pushConfigured: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON),
    });
  }
);

offlineHandler.delete(
  '/notifications/device-token',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = String(req.user.id || req.user.role);
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (token) {
      offlinePushTokens.set(userId, (offlinePushTokens.get(userId) || []).filter((t) => t !== token));
    }
    return ok(res, 'Push device removed', { removed: true });
  }
);

offlineHandler.post(
  '/notifications/test-push',
  authorizeRoles('admin', 'service_sup', 'insurance_sup'),
  (req, res) => {
    const category = OFFLINE_NOTIF_CATEGORIES.includes(req.body?.category) ? req.body.category : 'notice';
    const created = {
      _id: `notif-test-${Date.now()}`,
      targetRole: req.user.role,
      senderName: 'FIC System Check',
      senderRole: 'system',
      category,
      priority: 'normal',
      title: 'FIC Test Notification',
      body: `Demo-mode backend check delivered at ${new Date().toLocaleTimeString('en-IN')}.`,
      readBy: [],
      dismissedBy: [],
      createdAt: new Date().toISOString(),
    };
    state.notifications.unshift(created);
    return ok(
      res,
      'In-app test notification delivered (demo mode). Connect MongoDB and Firebase FCM for device push.',
      {
        notification: created,
        pushConfigured: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON),
        pushResult: { configured: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON), sent: 0 },
      },
      201
    );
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
      priority = 'normal',
      category = 'notice',
      actionPath = '',
    } = req.body || {};
    const cleanTitle = String(title).trim().slice(0, 120);
    const cleanBody = String(body).trim().slice(0, 500);
    if (cleanTitle.length < 3 || cleanBody.length < 3) {
      return fail(res, 'Please enter both a short title and a message.', 400);
    }
    const created = {
      _id: `notif-${Date.now()}`,
      targetRole,
      senderName: req.user.name || 'Supervisor',
      senderRole: req.user.role,
      category,
      priority,
      title: cleanTitle,
      body: cleanBody,
      actionPath: String(actionPath || '').trim().slice(0, 160),
      readBy: [String(req.user.id || req.user.role)],
      dismissedBy: [],
      createdAt: new Date().toISOString(),
    };
    state.notifications.unshift(created);
    return ok(res, 'Notification sent successfully', created, 201);
  }
);

offlineHandler.patch(
  '/notifications/read-all',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = String(req.user.id || req.user.role);
    const role = req.user.role;
    for (const n of state.notifications || []) {
      if (notifMatchesRole(n.targetRole, role)) {
        if (!Array.isArray(n.readBy)) n.readBy = [];
        if (!n.readBy.includes(userId)) n.readBy.push(userId);
      }
    }
    return ok(res, 'All notifications marked as read', { updated: true });
  }
);

offlineHandler.patch(
  '/notifications/:id/read',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = String(req.user.id || req.user.role);
    const n = (state.notifications || []).find((x) => x._id === req.params.id);
    if (!n) return ok(res, 'Notification acknowledged', { _id: req.params.id, isRead: true });
    if (!Array.isArray(n.readBy)) n.readBy = [];
    if (!n.readBy.includes(userId)) n.readBy.push(userId);
    return ok(res, 'Notification marked as read', { _id: n._id, isRead: true });
  }
);

offlineHandler.delete(
  '/notifications/:id',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  (req, res) => {
    const userId = String(req.user.id || req.user.role);
    const n = (state.notifications || []).find((x) => x._id === req.params.id);
    if (n) {
      if (!Array.isArray(n.dismissedBy)) n.dismissedBy = [];
      if (!n.dismissedBy.includes(userId)) n.dismissedBy.push(userId);
    }
    return ok(res, 'Notification dismissed', { _id: req.params.id, dismissed: true });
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
