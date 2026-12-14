import express from 'express';
import mongoose from 'mongoose';
import { ok, fail, verifyJWT } from './middleware/auth.js';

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
  franchises: [
    {
      _id: 'fr-01',
      franchiseCode: 'FIC-FR-001',
      garageName: 'AutoCare Hub Indiranagar',
      city: 'Bengaluru',
      district: 'Bengaluru Urban',
      state: 'Karnataka',
      pincode: '560038',
      approvedPincodes: ['560038', '560008'],
      authorizedServices: ['Periodic Maintenance', 'Foam & Interior Detailing', 'AC & Cooling Care'],
      supportedModes: ['shop_visit', 'doorstep'],
      bayCount: 6,
      techCount: 5,
      kycStatus: 'verified',
      royaltyRule: { type: 'percentage', value: 12 },
      ownerId: { _id: 'demo-franchise', name: 'Vikram Shetty', phone: '9000000002', email: 'franchise@ficcccp.in' },
      bankDetails: { accountName: 'AutoCare Hub Pvt Ltd', bankName: 'HDFC Bank', ifsc: 'HDFC0001234', accountNo: 'XXXXXX4821' },
      createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
    },
    {
      _id: 'fr-02',
      franchiseCode: null,
      garageName: 'Apex MotoSpa Koramangala',
      city: 'Bengaluru',
      district: 'Bengaluru Urban',
      state: 'Karnataka',
      pincode: '560034',
      approvedPincodes: ['560034'],
      authorizedServices: ['Foam & Interior Detailing', 'Ceramic Coating'],
      supportedModes: ['shop_visit'],
      bayCount: 4,
      techCount: 3,
      kycStatus: 'pending',
      royaltyRule: { type: 'percentage', value: 15 },
      ownerId: { _id: 'demo-pending', name: 'Suresh Gowda', phone: '9000000003', email: 'pending@ficcccp.in' },
      bankDetails: { accountName: 'Apex MotoSpa', bankName: 'ICICI Bank', ifsc: 'ICIC0000451', accountNo: 'XXXXXX9910' },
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
      category: 'Periodic Maintenance',
      tier: 'Basic',
      basePrice: 3899,
      estimatedMinutes: 120,
      supportedModes: ['shop_visit', 'doorstep'],
      isActive: true,
    },
    {
      _id: 'srv-02',
      code: 'SRV-DT-201',
      name: 'Foam Wash & Deep Interior Detailing',
      category: 'Foam & Interior Detailing',
      tier: 'Basic',
      basePrice: 1850,
      estimatedMinutes: 90,
      supportedModes: ['shop_visit', 'doorstep'],
      isActive: true,
    },
    {
      _id: 'srv-03',
      code: 'SRV-AC-301',
      name: 'AC Gas Refill & Cooling Coil Cleaning',
      category: 'AC & Cooling Care',
      tier: 'Specialized',
      basePrice: 2499,
      estimatedMinutes: 75,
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
      category: 'Equipment',
      price: 18500,
      stockQty: 12,
      unit: 'unit',
      isActive: true,
    },
    {
      _id: 'prod-02',
      sku: 'FIC-CM-204',
      name: '5W-30 Fully Synthetic Engine Oil (20L)',
      category: 'Consumables',
      price: 6400,
      stockQty: 4,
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
    { _id: 'demo-servicesup', name: 'Karthik Narayanan', email: 'servicesup@ficcccp.in', phone: '9000000004', role: 'service_sup', isActive: true },
    { _id: 'demo-insurancesup', name: 'Meera Deshmukh', email: 'insurancesup@ficcccp.in', phone: '9000000005', role: 'insurance_sup', isActive: true },
    { _id: 'demo-tech', name: 'Rajesh Kumar', email: 'tech@ficcccp.in', phone: '9000000006', role: 'technician', franchiseId: { _id: 'fr-01', garageName: 'AutoCare Hub Indiranagar' }, isActive: true, isOnDuty: true },
  ],
  customers: [
    { _id: 'demo-customer', name: 'Arjun Mehta', email: 'arjun@example.com', phone: '9880112233', role: 'customer', referralCode: 'FIC-CUST-1021', createdAt: new Date(Date.now() - 86400000 * 20).toISOString() },
    { _id: 'cust-02', name: 'Priya Nair', email: 'priya.nair@example.com', phone: '9900245811', role: 'customer', referralCode: 'FIC-CUST-1088', createdAt: new Date(Date.now() - 86400000 * 12).toISOString() },
  ],
  insuranceLeads: [
    {
      _id: 'ins-01',
      leadCode: 'INS-493',
      customerName: 'Ananya Rao',
      vehicleRegNo: 'KA-02-MG-5518',
      status: 'policy_issued',
      lockedRewardAmount: 500,
      assignedSupId: { _id: 'demo-insurancesup', name: 'Meera Deshmukh' },
      updatedAt: new Date().toISOString(),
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

// Public catalog
offlineHandler.get('/public/catalog', (req, res) => ok(res, 'Service catalog fetched', state.catalog));

// Protected routes below require valid demo JWT
offlineHandler.use(verifyJWT);

// Admin dashboard stats
offlineHandler.get('/admin/dashboard-stats', (req, res) => {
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
offlineHandler.get('/admin/franchises', (req, res) => ok(res, 'Franchises fetched', state.franchises));
offlineHandler.patch('/admin/franchises/:id/kyc', (req, res) => {
  const f = state.franchises.find((x) => x._id === req.params.id);
  if (!f) return fail(res, 'Franchise not found', 404);
  Object.assign(f, req.body);
  if (f.kycStatus === 'verified' && !f.franchiseCode) {
    f.franchiseCode = `FIC-FR-${String(state.franchises.length + 1).padStart(3, '0')}`;
  }
  return ok(res, 'Franchise KYC updated', f);
});

// Pincodes
offlineHandler.get('/admin/pincodes', (req, res) => ok(res, 'Pincodes fetched', state.pincodes));
offlineHandler.post('/admin/pincodes', (req, res) => {
  const created = { _id: `pin-${Date.now()}`, ...req.body, isActive: true, mappedFranchises: [] };
  state.pincodes.push(created);
  return ok(res, 'Pincode created', created, 201);
});

// Catalog
offlineHandler.post('/admin/catalog', (req, res) => {
  const created = { _id: `srv-${Date.now()}`, isActive: true, ...req.body };
  state.catalog.unshift(created);
  return ok(res, 'Service created', created, 201);
});
offlineHandler.put('/admin/catalog/:id', (req, res) => {
  const item = state.catalog.find((c) => c._id === req.params.id);
  if (!item) return fail(res, 'Service not found', 404);
  Object.assign(item, req.body);
  return ok(res, 'Service updated', item);
});

// Settlements & Ledger
offlineHandler.get('/admin/settlements', (req, res) => ok(res, 'Settlements fetched', state.settlements));
offlineHandler.patch('/admin/settlements/:id', (req, res) => {
  const item = state.settlements.find((s) => s._id === req.params.id);
  if (!item) return fail(res, 'Settlement not found', 404);
  Object.assign(item, req.body);
  return ok(res, 'Settlement updated', item);
});

offlineHandler.get('/admin/ledger', (req, res) => {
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

offlineHandler.patch('/admin/ledger/:id/dispatch', (req, res) => {
  const entry = state.ledgerEntries.find((e) => e._id === req.params.id);
  if (!entry) return fail(res, 'Ledger entry not found', 404);
  entry.settlementStatus = 'dispatched';
  entry.dispatchedAt = new Date().toISOString();
  entry.gatewayOrBankRef = req.body.bankUtr || `UTR-${Date.now().toString().slice(-8)}`;
  return ok(res, 'Franchise payout dispatched and logged', entry);
});

// Settings
offlineHandler.get('/admin/settings/referral-config', (req, res) => ok(res, 'Referral config fetched', state.techReferralConfig));
offlineHandler.put('/admin/settings/referral-config', (req, res) => {
  state.techReferralConfig = { ...state.techReferralConfig, ...req.body, updatedAt: new Date().toISOString() };
  return ok(res, 'Technician referral rate updated', state.techReferralConfig);
});
offlineHandler.put('/admin/settings/settlement-hold', (req, res) => {
  state.settlementHoldDays = Number(req.body.settlementHoldDays) || 3;
  return ok(res, `Settlement holding window set to ${state.settlementHoldDays} days`, { settlementHoldDays: state.settlementHoldDays });
});

// Referral payouts
offlineHandler.get('/admin/referral-payouts', (req, res) => ok(res, 'Referral payouts fetched', state.referralPayouts));
offlineHandler.patch('/admin/referral-payouts/:id/pay', (req, res) => {
  const p = state.referralPayouts.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Payout not found', 404);
  p.payoutStatus = 'paid';
  p.payoutRef = req.body.payoutRef || `UPI-${Date.now()}`;
  p.paidAt = new Date().toISOString();
  return ok(res, 'Technician referral reward paid', p);
});

// Staff, Customers, Supervisor Work, Audit Logs
offlineHandler.get('/admin/staff', (req, res) => ok(res, 'Staff fetched', state.staff));
offlineHandler.post('/admin/staff', (req, res) => {
  const created = { _id: `stf-${Date.now()}`, isActive: true, ...req.body };
  state.staff.unshift(created);
  return ok(res, 'Staff account created', created, 201);
});
offlineHandler.get('/admin/customers', (req, res) => ok(res, 'Customers fetched', state.customers));
offlineHandler.get('/admin/supervisor-work', (req, res) =>
  ok(res, 'Supervisor work fetched', {
    qcBookings: state.bookings,
    escalations: state.reports,
    insuranceLeads: state.insuranceLeads,
  })
);
offlineHandler.get('/admin/audit-logs', (req, res) => ok(res, 'Audit logs fetched', state.auditLogs));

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

// Bookings & Service Supervisor endpoints
offlineHandler.get('/bookings', (req, res) =>
  ok(res, 'Bookings fetched', { bookings: state.bookings, estimates: [] })
);
offlineHandler.patch('/bookings/:id/delay-update', (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  Object.assign(b, req.body, { slaStatus: 'delayed', updatedAt: new Date().toISOString() });
  return ok(res, 'Delay update saved', b);
});
offlineHandler.patch('/bookings/:id/qc-review', (req, res) => {
  const b = state.bookings.find((x) => x._id === req.params.id);
  if (!b) return fail(res, 'Booking not found', 404);
  b.status = req.body.approved === false || req.body.decision === 'reject' ? 'rework_required' : 'completed';
  b.updatedAt = new Date().toISOString();
  return ok(res, 'QC review recorded', b);
});
offlineHandler.get('/service-sup/daily-reports', (req, res) => ok(res, 'Daily reports fetched', state.dailyReports));
offlineHandler.post('/service-sup/daily-reports', (req, res) => {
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
offlineHandler.get('/service-sup/revenue-summary', (req, res) =>
  ok(res, 'Revenue summary fetched', {
    completedRevenue: 5749,
    pendingRevenue: 6398,
    totalRoyalty: 690,
    netFranchisePayable: 5059,
  })
);

// Store products & orders
offlineHandler.get('/store/products', (req, res) => ok(res, 'Store products fetched', state.storeProducts));
offlineHandler.post('/store/products', (req, res) => {
  const created = { _id: `prod-${Date.now()}`, isActive: true, ...req.body };
  state.storeProducts.unshift(created);
  return ok(res, 'Product added', created, 201);
});
offlineHandler.put('/store/products/:id', (req, res) => {
  const p = state.storeProducts.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Product not found', 404);
  Object.assign(p, req.body);
  return ok(res, 'Product updated', p);
});
offlineHandler.patch('/store/products/:id/stock', (req, res) => {
  const p = state.storeProducts.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 'Product not found', 404);
  p.stockQty = Math.max(0, Number(p.stockQty || 0) + Number(req.body.adjustment || 0));
  return ok(res, 'Stock adjusted', p);
});
offlineHandler.get('/store/orders', (req, res) => ok(res, 'Store orders fetched', state.storeOrders));
offlineHandler.patch('/store/orders/:id', (req, res) => {
  const o = state.storeOrders.find((x) => x._id === req.params.id);
  if (!o) return fail(res, 'Order not found', 404);
  Object.assign(o, req.body);
  return ok(res, 'Order updated', o);
});

// Catch-all for any other API route when MongoDB is offline
offlineHandler.use((req, res) => {
  if (req.method === 'GET') {
    return ok(res, 'Offline demo fallback', []);
  }
  return ok(res, 'Action acknowledged in offline demo mode', req.body || {});
});

export function offlineDemoMiddleware(req, res, next) {
  if (mongoose.connection.readyState === 1) return next();
  if (req.path === '/health' || req.path.startsWith('/auth')) return next();
  return offlineHandler(req, res, next);
}
