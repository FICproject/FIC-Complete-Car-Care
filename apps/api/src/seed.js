import bcrypt from 'bcryptjs';
import { User } from './models/User.js';
import { Pincode } from './models/Pincode.js';
import { ServiceCatalog } from './models/ServiceCatalog.js';
import { Franchise } from './models/Franchise.js';
import { Vehicle } from './models/Vehicle.js';
import { ServiceBooking } from './models/ServiceBooking.js';
import { Estimate } from './models/Estimate.js';
import { InsuranceLead } from './models/InsuranceLead.js';
import { ReferralRewardLedger } from './models/ReferralRewardLedger.js';
import { PlatformSettings } from './models/PlatformSettings.js';
import { StoreProduct } from './models/StoreProduct.js';
import { StoreOrder } from './models/StoreOrder.js';
import { PaymentAndRoyalty } from './models/PaymentAndRoyalty.js';
import { SupervisorReport } from './models/SupervisorReport.js';
import { SupportTicket, Review, AuditLog, Notification } from './models/SupportAndAudit.js';

export async function seedDatabaseIfEmpty() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) return;

  console.log('[SEED] Seeding FIC CCCP database...');
  const passwordHash = await bcrypt.hash('Password@123', 10);

  // 1. PlatformSettings
  const settings = await PlatformSettings.create({
    singletonKey: 'global_config',
    techReferralConfig: {
      isEnabled: true,
      rewardMode: 'fixed',
      fixedAmount: 300,
      tieredAmounts: { comprehensive: 400, standaloneOd: 250, thirdParty: 150 },
    },
  });

  // 2. Users (Admin, Supervisors, Customer)
  const admin = await User.create({
    name: 'Vikramaditya Rao',
    phone: '9000000001',
    email: 'admin@ficcccp.in',
    passwordHash,
    role: 'admin',
    referralCode: 'FIC-ADM-001',
  });

  const serviceSup = await User.create({
    name: 'Karthik Nair',
    phone: '9000000003',
    email: 'servicesup@ficcccp.in',
    passwordHash,
    role: 'service_sup',
    assignedZone: 'Bengaluru South',
    referralCode: 'FIC-SSUP-01',
  });

  const insuranceSup = await User.create({
    name: 'Meera Deshmukh',
    phone: '9000000004',
    email: 'insurancesup@ficcccp.in',
    passwordHash,
    role: 'insurance_sup',
    assignedZone: 'Bengaluru Metro',
    referralCode: 'FIC-ISUP-01',
  });

  const customer = await User.create({
    name: 'Arjun Sharma',
    phone: '9876543210',
    email: 'arjun@example.com',
    passwordHash,
    role: 'customer',
    referralCode: 'FIC-CUST-882',
  });

  const franchiseOwner1 = await User.create({
    name: 'Suresh Menon',
    phone: '9000000002',
    email: 'franchise@ficcccp.in',
    passwordHash,
    role: 'franchise_owner',
    referralCode: 'FIC-FRN-001',
  });

  const franchiseOwner2 = await User.create({
    name: 'Ramesh Gowda',
    phone: '9000000012',
    email: 'apex@ficcccp.in',
    passwordHash,
    role: 'franchise_owner',
    referralCode: 'FIC-FRN-002',
  });

  const pendingOwner = await User.create({
    name: 'Deepak Kulkarni',
    phone: '9000000022',
    email: 'pending@ficcccp.in',
    passwordHash,
    role: 'franchise_owner',
    referralCode: 'FIC-FRN-003',
  });

  // 3. Franchises
  const franchise1 = await Franchise.create({
    franchiseCode: 'FIC-FR-001',
    ownerId: franchiseOwner1._id,
    garageName: 'AutoCare Hub',
    address: '42, MG Road, Indiranagar',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    pincode: '560001',
    approvedPincodes: ['560001', '560002'],
    authorizedServices: ['Foam & Interior Detailing', 'Periodic Car Maintenance', 'Ceramic & PPF Protection', 'AC, Battery & Mechanical'],
    supportedModes: ['shop_visit', 'doorstep'],
    bayCount: 6,
    premisesType: 'rented',
    techCount: 5,
    panNumber: 'ABCDE1234F',
    aadhaarNumber: '123456789012',
    gstin: '29ABCDE1234F1Z5',
    tradeLicenseNo: 'BBMP-TL-2026-881',
    mouSigned: true,
    royaltyRule: { type: 'percentage', value: 15 },
    bankDetails: { accountHolder: 'AutoCare Hub Pvt Ltd', accountNumber: '50200012345678', ifsc: 'HDFC0000123', upiId: 'autocare@hdfcbank' },
    kycStatus: 'verified',
    rating: 4.8,
  });

  const franchise2 = await Franchise.create({
    franchiseCode: 'FIC-FR-002',
    ownerId: franchiseOwner2._id,
    garageName: 'Apex Garage & Studio',
    address: '18, 100 Feet Road, Koramangala',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    pincode: '560001',
    approvedPincodes: ['560001', '560034'],
    authorizedServices: ['Foam & Interior Detailing', 'Periodic Car Maintenance', 'Ceramic & PPF Protection'],
    supportedModes: ['shop_visit', 'doorstep'],
    bayCount: 4,
    premisesType: 'owned',
    techCount: 3,
    panNumber: 'FGHIJ5678K',
    aadhaarNumber: '987654321098',
    gstin: '29FGHIJ5678K1Z2',
    tradeLicenseNo: 'BBMP-TL-2026-442',
    mouSigned: true,
    royaltyRule: { type: 'percentage', value: 12 },
    bankDetails: { accountHolder: 'Apex Garage', accountNumber: '50200087654321', ifsc: 'ICIC0000456', upiId: 'apex@icici' },
    kycStatus: 'verified',
    rating: 4.6,
  });

  await Franchise.create({
    ownerId: pendingOwner._id,
    garageName: 'ShineWorks Detailing Studio',
    address: '9, Whitefield Main Road',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    pincode: '560066',
    approvedPincodes: [],
    authorizedServices: ['Foam & Interior Detailing', 'Ceramic & PPF Protection'],
    supportedModes: ['shop_visit'],
    bayCount: 3,
    premisesType: 'rented',
    techCount: 2,
    panNumber: 'KLMNO9012P',
    aadhaarNumber: '456789123456',
    gstin: '29KLMNO9012P1Z9',
    tradeLicenseNo: 'BBMP-TL-2026-991',
    mouSigned: true,
    kycStatus: 'pending',
  });

  franchiseOwner1.franchiseId = franchise1._id;
  await franchiseOwner1.save();
  franchiseOwner2.franchiseId = franchise2._id;
  await franchiseOwner2.save();

  // 4. Technicians
  const tech1 = await User.create({
    name: 'Rajesh Kumar',
    phone: '9000000005',
    email: 'tech@ficcccp.in',
    passwordHash,
    role: 'technician',
    franchiseId: franchise1._id,
    recruitedBy: 'franchise_owner',
    skills: ['Foam Wash', 'Interior Detailing', 'Periodic Service'],
    payoutUpiId: 'rajesh.tech@okicici',
    referralCode: 'FIC-TECH-05',
    isOnDuty: true,
  });

  const tech2 = await User.create({
    name: 'Sunil Verma',
    phone: '9000000015',
    email: 'sunil.tech@ficcccp.in',
    passwordHash,
    role: 'technician',
    franchiseId: franchise1._id,
    recruitedBy: 'admin',
    skills: ['Ceramic Coating', 'PPF', 'AC & Battery'],
    payoutUpiId: 'sunil.v@okaxis',
    referralCode: 'FIC-TECH-15',
    isOnDuty: true,
  });

  // 5. Pincodes (Multi-franchise per pincode)
  await Pincode.create([
    {
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      city: 'Bengaluru',
      pincode: '560001',
      isActive: true,
      mappedFranchises: [
        { franchiseId: franchise1._id, authorizedCategories: ['Foam & Interior Detailing', 'Periodic Car Maintenance', 'Ceramic & PPF Protection', 'AC, Battery & Mechanical'], allowedModes: ['shop_visit', 'doorstep'] },
        { franchiseId: franchise2._id, authorizedCategories: ['Foam & Interior Detailing', 'Periodic Car Maintenance', 'Ceramic & PPF Protection'], allowedModes: ['shop_visit', 'doorstep'] },
      ],
    },
    {
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      city: 'Bengaluru',
      pincode: '560002',
      isActive: true,
      mappedFranchises: [
        { franchiseId: franchise1._id, authorizedCategories: ['Foam & Interior Detailing', 'Periodic Car Maintenance'], allowedModes: ['shop_visit', 'doorstep'] },
      ],
    },
    {
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      city: 'Bengaluru',
      pincode: '560034',
      isActive: true,
      mappedFranchises: [
        { franchiseId: franchise2._id, authorizedCategories: ['Foam & Interior Detailing', 'Ceramic & PPF Protection'], allowedModes: ['shop_visit', 'doorstep'] },
      ],
    },
  ]);

  // 6. ServiceCatalog
  const services = await ServiceCatalog.create([
    {
      categoryName: 'Foam & Interior Detailing',
      serviceName: 'Deep Foam Wash & Interior Vacuuming',
      description: 'Snow foam exterior wash, interior deep vacuuming, dashboard dressing, and alloy cleaning.',
      pricingModel: 'package',
      basePrice: 799,
      doorstepCharge: 149,
      estimatedDurationMins: 60,
      allowedModes: ['shop_visit', 'doorstep'],
      requiredSkills: ['Foam Wash'],
      highlights: ['pH-Neutral Snow Foam', 'Interior Sanitization', 'Tyre & Alloy Polish'],
    },
    {
      categoryName: 'Periodic Car Maintenance',
      serviceName: 'Complete 40-Point Periodic Service',
      description: 'Synthetic engine oil replacement, oil/air filter change, brake inspection, and fluid top-up.',
      pricingModel: 'package',
      basePrice: 2499,
      doorstepCharge: 249,
      estimatedDurationMins: 150,
      allowedModes: ['shop_visit', 'doorstep'],
      requiredSkills: ['Periodic Service'],
      highlights: ['OEM Grade Oil & Filter', '40-Point Health Check', 'Computerized Diagnostics'],
    },
    {
      categoryName: 'Ceramic & PPF Protection',
      serviceName: '9H Ceramic Paint Protection',
      description: 'Multi-stage paint correction followed by 9H hydrophobic ceramic coating.',
      pricingModel: 'package',
      basePrice: 9999,
      doorstepCharge: 0,
      estimatedDurationMins: 360,
      allowedModes: ['shop_visit'],
      requiredSkills: ['Ceramic Coating'],
      highlights: ['3-Year Gloss Warranty', 'UV & Acid Rain Shield', 'Hydrophobic Finish'],
    },
    {
      categoryName: 'AC, Battery & Mechanical',
      serviceName: 'AC Gas Top-Up & Cooling Audit',
      description: 'AC refrigerant recharge, compressor pressure test, and cabin filter cleaning.',
      pricingModel: 'fixed',
      basePrice: 1199,
      doorstepCharge: 199,
      estimatedDurationMins: 90,
      allowedModes: ['shop_visit', 'doorstep'],
      requiredSkills: ['AC & Battery'],
      highlights: ['R134a Refrigerant', 'Leakage Detection', 'Vent Sanitization'],
    },
  ]);

  // 7. Vehicles
  const vehicle1 = await Vehicle.create({
    ownerId: customer._id,
    registrationNumber: 'KA-01-MJ-4321',
    make: 'Hyundai',
    model: 'Creta',
    variant: 'SX Petrol',
    fuelType: 'Petrol',
    year: 2023,
    vehicleClass: 'SUV',
    insuranceExpiry: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000),
  });

  const vehicle2 = await Vehicle.create({
    ownerId: customer._id,
    registrationNumber: 'KA-03-AB-7788',
    make: 'Tata',
    model: 'Nexon EV',
    variant: 'Max XZ+',
    fuelType: 'EV',
    year: 2024,
    vehicleClass: 'EV',
    insuranceExpiry: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
  });

  // 8. ServiceBookings
  const now = Date.now();
  const booking1 = await ServiceBooking.create({
    bookingCode: 'FIC-1042',
    customerId: customer._id,
    vehicleId: vehicle1._id,
    vehicleSnapshot: { registrationNumber: 'KA-01-MJ-4321', make: 'Hyundai', model: 'Creta', fuelType: 'Petrol', year: 2023 },
    servicePincode: '560001',
    serviceAddress: '12, Lavelle Road, Bengaluru',
    serviceMode: 'doorstep',
    franchiseId: franchise1._id,
    assignedTechId: tech1._id,
    servicePackage: { serviceId: services[0]._id, serviceName: services[0].serviceName, categoryName: services[0].categoryName },
    price: 948,
    scheduledDate: '2026-12-04',
    timeSlot: '11:00 AM - 12:30 PM',
    status: 'in_progress',
    beforePhotoUrl: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=600&q=80',
    slaDeadline: new Date(now + 45 * 60 * 1000),
    startedAt: new Date(now - 30 * 60 * 1000),
  });

  const booking2 = await ServiceBooking.create({
    bookingCode: 'FIC-1037',
    customerId: customer._id,
    vehicleId: vehicle2._id,
    vehicleSnapshot: { registrationNumber: 'KA-03-AB-7788', make: 'Tata', model: 'Nexon EV', fuelType: 'EV', year: 2024 },
    servicePincode: '560001',
    serviceMode: 'shop_visit',
    franchiseId: franchise1._id,
    assignedTechId: tech2._id,
    servicePackage: { serviceId: services[1]._id, serviceName: services[1].serviceName, categoryName: services[1].categoryName },
    price: 2499,
    scheduledDate: '2026-12-04',
    timeSlot: '09:30 AM - 12:00 PM',
    status: 'qc_pending',
    beforePhotoUrl: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=600&q=80',
    afterPhotoUrl: 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=600&q=80',
    qcChecklist: { exteriorWash: true, interiorVac: true, glassMirrors: true, tyresWheels: true, zeroScratches: true },
    slaDeadline: new Date(now - 15 * 60 * 1000), // overdue for SLA alert demo
    startedAt: new Date(now - 180 * 60 * 1000),
  });

  const booking3 = await ServiceBooking.create({
    bookingCode: 'FIC-1035',
    customerId: customer._id,
    vehicleId: vehicle1._id,
    vehicleSnapshot: { registrationNumber: 'KA-01-MJ-4321', make: 'Hyundai', model: 'Creta', fuelType: 'Petrol', year: 2023 },
    servicePincode: '560001',
    serviceMode: 'shop_visit',
    franchiseId: franchise1._id,
    assignedTechId: tech1._id,
    servicePackage: { serviceId: services[3]._id, serviceName: services[3].serviceName, categoryName: services[3].categoryName },
    price: 1199,
    scheduledDate: '2026-12-03',
    timeSlot: '02:00 PM - 03:30 PM',
    status: 'delivered',
    beforePhotoUrl: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=600&q=80',
    afterPhotoUrl: 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=600&q=80',
    slaDeadline: new Date(now - 24 * 60 * 60 * 1000),
    completedAt: new Date(now - 22 * 60 * 60 * 1000),
    deliveredAt: new Date(now - 20 * 60 * 60 * 1000),
  });

  // 9. Estimate on booking1
  await Estimate.create({
    bookingId: booking1._id,
    submittedBy: tech1._id,
    version: 1,
    lineItems: [
      { description: 'Front Brake Pad Cleaning & Caliper Greasing', amount: 450, approved: true },
      { description: 'Wiper Blade Replacement (Pair)', amount: 200, approved: true },
    ],
    totalAmount: 650,
    customerDecision: 'pending',
  });

  // 10. PaymentsAndRoyalty
  await PaymentAndRoyalty.create([
    {
      bookingId: booking1._id,
      franchiseId: franchise1._id,
      idempotencyKey: 'idem_fic_1042',
      amount: 948,
      providerRef: 'PAY_FIC_99812',
      paymentStatus: 'paid',
      royaltyBreakdown: { grossAmount: 948, discounts: 0, taxes: 0, gatewayFees: 0, refunds: 0, netCollections: 948, companyRoyalty: 142, franchisePayable: 806 },
      settlementStatus: 'pending_completion',
    },
    {
      bookingId: booking3._id,
      franchiseId: franchise1._id,
      idempotencyKey: 'idem_fic_1035',
      amount: 1199,
      providerRef: 'PAY_FIC_99750',
      paymentStatus: 'paid',
      royaltyBreakdown: { grossAmount: 1199, discounts: 0, taxes: 0, gatewayFees: 0, refunds: 0, netCollections: 1199, companyRoyalty: 180, franchisePayable: 1019 },
      settlementStatus: 'ready_for_payout',
    },
  ]);

  // 11. InsuranceLeads & ReferralRewardLedger
  const lead1 = await InsuranceLead.create({
    leadCode: 'INS-512',
    recordCategory: 'policy_enquiry',
    referredBy: tech1._id,
    referrerRole: 'technician',
    lockedRewardAmount: settings.techReferralConfig.fixedAmount,
    customerName: 'Rohan Malhotra',
    customerPhone: '9845011223',
    vehicleRegNo: 'KA-01-AB-1234',
    inquiryType: 'Renewal',
    vehicleDetails: { vehicleClass: 'SUV', makeModelVariant: 'Kia Seltos HTX', regYear: '2022', rto: 'KA-01' },
    policyDetails: { policyType: 'comprehensive', prevInsurer: 'HDFC Ergo', ncbPercent: 25, addOns: ['Zero Dep', 'Engine Protect'] },
    assignedSupId: insuranceSup._id,
    status: 'quote_sent',
  });

  const lead2 = await InsuranceLead.create({
    leadCode: 'INS-490',
    recordCategory: 'policy_enquiry',
    referredBy: tech1._id,
    referrerRole: 'technician',
    lockedRewardAmount: 300,
    customerName: 'Priya Nair',
    customerPhone: '9845099887',
    vehicleRegNo: 'KA-01-PQ-7766',
    inquiryType: 'Renewal',
    vehicleDetails: { vehicleClass: 'Sedan', makeModelVariant: 'Honda City ZX', regYear: '2021', rto: 'KA-01' },
    policyDetails: { policyType: 'comprehensive', prevInsurer: 'ICICI Lombard', ncbPercent: 35, quotedPremium: 14800, insurerPartner: 'ICICI Lombard', policyNumber: 'ICICI-MOT-882910' },
    docs: { issuedPolicyPdfUrl: '/docs/sample-policy.pdf' },
    assignedSupId: insuranceSup._id,
    status: 'policy_issued',
  });

  await ReferralRewardLedger.create({
    rewardCode: 'REW-2026-001',
    leadId: lead2._id,
    technicianId: tech1._id,
    franchiseId: franchise1._id,
    policyType: 'comprehensive',
    rewardAmount: 300,
    payoutStatus: 'approved_pending_payout',
  });

  // 12. StoreProducts & StoreOrders
  const products = await StoreProduct.create([
    { name: 'FIC Pro Snow Foam Shampoo (20L)', sku: 'FIC-CHM-001', category: 'Chemicals', b2bPrice: 2400, mrp: 3200, stockQty: 45, warrantyMonths: 0 },
    { name: 'High-Pressure Car Washer 180 Bar', sku: 'FIC-EQP-012', category: 'Equipment', b2bPrice: 14500, mrp: 18999, stockQty: 12, warrantyMonths: 24 },
    { name: '9H Ceramic Coating Kit (50ml)', sku: 'FIC-PPF-004', category: 'PPF & Detailing', b2bPrice: 3200, mrp: 4500, stockQty: 30, warrantyMonths: 12 },
    { name: 'FIC Branded Technician Uniform Set', sku: 'FIC-UNI-002', category: 'Uniforms & Toolkits', b2bPrice: 850, mrp: 1200, stockQty: 100, warrantyMonths: 0 },
  ]);

  await StoreOrder.create({
    orderCode: 'ORD-2026-101',
    franchiseId: franchise1._id,
    orderedBy: franchiseOwner1._id,
    items: [{ productId: products[0]._id, name: products[0].name, sku: products[0].sku, qty: 2, unitPrice: 2400 }],
    totalAmount: 4800,
    paymentRef: 'UTR9988112233',
    status: 'pending_verification',
  });

  // 13. SupervisorReport & AuditLog
  await SupervisorReport.create({
    reportCode: 'ESC-101',
    submittedBy: serviceSup._id,
    supervisorRole: 'service_sup',
    targetType: 'booking',
    targetId: booking2._id,
    targetLabel: 'FIC-1037 (AutoCare Hub)',
    issueCategory: 'SLA Breach',
    description: 'Job exceeded 150-min turnaround SLA by 15 minutes before QC submission.',
    status: 'open',
  });

  await AuditLog.create({
    actorId: admin._id,
    actorRole: 'admin',
    action: 'SYSTEM_SEED_INITIALIZED',
    entityType: 'PlatformSettings',
    entityId: settings._id.toString(),
    details: 'Initial FIC CCCP platform data seeded.',
  });

  await Notification.create({
    userId: customer._id,
    title: 'Extra Work Estimate Submitted',
    body: 'Technician Rajesh Kumar submitted Estimate v1 (INR 650) for booking FIC-1042.',
  });

  console.log('[SEED] FIC CCCP database seeded successfully.');
}
