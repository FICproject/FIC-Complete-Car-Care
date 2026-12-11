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
import { VehicleMasterCatalog } from './models/VehicleMasterCatalog.js';
import { CarModelInsurancePolicy } from './models/CarModelInsurancePolicy.js';
import { InsuranceCatalogPlan } from './models/InsuranceCatalogPlan.js';
import { MasterPaymentLedger } from './models/MasterPaymentLedger.js';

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

  const pendingOwner2 = await User.create({
    name: 'Manoj Tiwari',
    phone: '9000000032',
    email: 'metro@ficcccp.in',
    passwordHash,
    role: 'franchise_owner',
    referralCode: 'FIC-FRN-004',
  });

  await Franchise.create({
    ownerId: pendingOwner2._id,
    garageName: 'Metro Auto Spa & Service',
    address: '21, Bannerghatta Road',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    pincode: '560076',
    approvedPincodes: [],
    authorizedServices: ['Foam & Interior Detailing', 'Periodic Car Maintenance'],
    supportedModes: ['shop_visit', 'doorstep'],
    bayCount: 5,
    premisesType: 'owned',
    techCount: 4,
    panNumber: 'PQRST3456L',
    aadhaarNumber: '789012345678',
    gstin: '29PQRST3456L1Z4',
    tradeLicenseNo: 'BBMP-TL-2026-774',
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

  await ReferralRewardLedger.create([
    {
      rewardCode: 'REW-2026-001',
      leadId: lead2._id,
      technicianId: tech1._id,
      franchiseId: franchise1._id,
      policyType: 'comprehensive',
      rewardAmount: 300,
      payoutStatus: 'approved_pending_payout',
    },
    {
      rewardCode: 'REW-2026-002',
      leadId: lead1._id,
      technicianId: tech2._id,
      franchiseId: franchise1._id,
      policyType: 'comprehensive',
      rewardAmount: 300,
      payoutStatus: 'approved_pending_payout',
    },
  ]);

  // 12. StoreProducts & StoreOrders (8 Realistic Car Service Tools & Machines)
  const products = await StoreProduct.create([
    {
      sku: 'FIC-PW-101',
      name: 'Commercial High-Pressure Car Washer (180 Bar)',
      brand: 'Karcher',
      category: 'Pressure Washers & Vacuums',
      description: '2.8 kW induction motor heavy-duty pressure washer with 10m steel-braided hose, brass lance, and foam cannon attachment.',
      b2bPrice: 18500,
      mrp: 23999,
      stockQty: 14,
      lowStockThreshold: 5,
      warrantyMonths: 12,
      imageUrl: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=500&q=75',
    },
    {
      sku: 'FIC-VC-102',
      name: '30L Wet & Dry Industrial Interior Vacuum Cleaner',
      brand: 'Bosch',
      category: 'Pressure Washers & Vacuums',
      description: 'Dual-motor 2400W stainless-steel tank vacuum with crevice nozzles, upholstery brush, and HEPA filtration.',
      b2bPrice: 9200,
      mrp: 12499,
      stockQty: 22,
      lowStockThreshold: 5,
      warrantyMonths: 12,
    },
    {
      sku: 'FIC-PL-201',
      name: 'Dual-Action Random Orbital Car Polisher (15mm Throw)',
      brand: 'Rupes',
      category: 'Polishing & Detailing Machines',
      description: 'Variable-speed 900W DA polisher with 5-inch backing plate and low vibration for swirl-free compounding.',
      b2bPrice: 11800,
      mrp: 15500,
      stockQty: 9,
      lowStockThreshold: 5,
      warrantyMonths: 12,
    },
    {
      sku: 'FIC-ST-202',
      name: 'Dry Steam Interior & AC Sanitizer Machine',
      brand: 'SteamPro',
      category: 'Polishing & Detailing Machines',
      description: 'High-temperature 170°C pressurized steam cleaner for chemical-free seat sanitization and AC vent disinfection.',
      b2bPrice: 16400,
      mrp: 21000,
      stockQty: 4,
      lowStockThreshold: 5,
      warrantyMonths: 12,
    },
    {
      sku: 'FIC-DG-301',
      name: 'OBD2 Full-System Car Diagnostic Scanner Tablet',
      brand: 'Launch',
      category: 'Diagnostics & Air Tools',
      description: '8-inch touchscreen diagnostic scanner supporting engine, ABS, SRS, transmission fault codes, and service resets.',
      b2bPrice: 24500,
      mrp: 31000,
      stockQty: 7,
      lowStockThreshold: 5,
      warrantyMonths: 24,
    },
    {
      sku: 'FIC-AC-302',
      name: '1/2-Inch Twin-Hammer Pneumatic Impact Wrench',
      brand: 'Ingersoll Rand',
      category: 'Diagnostics & Air Tools',
      description: 'High-torque 1100 Nm air impact gun for rapid wheel lug nut removal and suspension work.',
      b2bPrice: 6800,
      mrp: 8900,
      stockQty: 19,
      lowStockThreshold: 5,
      warrantyMonths: 12,
    },
    {
      sku: 'FIC-TK-401',
      name: '108-Piece Chrome Vanadium Mechanic Socket & Tool Kit',
      brand: 'Stanley',
      category: 'Hand Toolkits & Lifts',
      description: 'Complete workshop blow-molded toolkit with 1/4" & 1/2" ratchets, metric sockets, torx bits, and spanners.',
      b2bPrice: 4800,
      mrp: 6500,
      stockQty: 30,
      lowStockThreshold: 5,
      warrantyMonths: 24,
    },
    {
      sku: 'FIC-JK-402',
      name: '3-Ton Low-Profile Hydraulic Floor Jack + Jack Stands',
      brand: 'Michelin',
      category: 'Hand Toolkits & Lifts',
      description: 'Heavy-duty steel dual-pump hydraulic trolley jack (75mm min height) bundled with 3-ton safety ratchet stands.',
      b2bPrice: 8900,
      mrp: 11500,
      stockQty: 11,
      lowStockThreshold: 5,
      warrantyMonths: 12,
      imageUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&q=75',
    },
    {
      sku: 'FIC-CH-501',
      name: 'FIC Pro Snow Foam Shampoo (20L Can)',
      brand: 'FIC Chem',
      category: 'Car Care Chemicals & PPF',
      description: 'pH-neutral high-foam car wash concentrate safe for ceramic-coated and PPF-wrapped vehicles.',
      b2bPrice: 2400,
      mrp: 3200,
      stockQty: 45,
      lowStockThreshold: 10,
      warrantyMonths: 0,
      imageUrl: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=500&q=75',
    },
    {
      sku: 'FIC-PP-502',
      name: '9H Nano Ceramic Coating Kit (50ml)',
      brand: '3M',
      category: 'Car Care Chemicals & PPF',
      description: 'Professional 9H hydrophobic ceramic paint protection kit with 2 suede applicators and microfiber towels.',
      b2bPrice: 3200,
      mrp: 4500,
      stockQty: 18,
      lowStockThreshold: 5,
      warrantyMonths: 12,
      imageUrl: 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=500&q=75',
    },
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
  await SupervisorReport.create([
    {
      reportCode: 'ESC-101',
      submittedBy: serviceSup._id,
      supervisorRole: 'service_sup',
      targetType: 'booking',
      targetId: booking2._id,
      targetLabel: 'FIC-1037 (AutoCare Hub)',
      issueCategory: 'SLA Breach',
      description: 'Job exceeded 150-min turnaround SLA by 15 minutes before QC submission.',
      status: 'open',
    },
    {
      reportCode: 'ESC-102',
      submittedBy: serviceSup._id,
      supervisorRole: 'service_sup',
      targetType: 'technician',
      targetId: tech2._id,
      targetLabel: 'Tech: Sunil Verma (AutoCare Hub)',
      issueCategory: 'Workmanship Quality',
      description: 'Repeated rework on alloy wheel detailing in 2 consecutive jobs.',
      status: 'open',
    },
  ]);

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

  // 14. VehicleMasterCatalog (Indian Market Seed)
  await VehicleMasterCatalog.create([
    { brand: 'Maruti Suzuki', carType: 'Hatchback', model: 'Swift', variants: ['LXi', 'VXi', 'ZXi'], fuelTypes: ['Petrol', 'CNG'] },
    { brand: 'Maruti Suzuki', carType: 'Hatchback', model: 'Baleno', variants: ['Sigma', 'Delta', 'Zeta', 'Alpha'], fuelTypes: ['Petrol', 'CNG'] },
    { brand: 'Maruti Suzuki', carType: 'Sedan', model: 'Dzire', variants: ['LXi', 'VXi', 'ZXi'], fuelTypes: ['Petrol', 'CNG'] },
    { brand: 'Maruti Suzuki', carType: 'Compact SUV', model: 'Brezza', variants: ['LXi', 'VXi', 'ZXi+'], fuelTypes: ['Petrol', 'CNG'] },
    { brand: 'Maruti Suzuki', carType: 'SUV', model: 'Grand Vitara', variants: ['Sigma', 'Delta', 'Zeta', 'Alpha'], fuelTypes: ['Petrol', 'Hybrid'] },
    { brand: 'Maruti Suzuki', carType: 'MUV', model: 'Ertiga', variants: ['LXi', 'VXi', 'ZXi'], fuelTypes: ['Petrol', 'CNG'] },

    { brand: 'Hyundai', carType: 'Hatchback', model: 'i20', variants: ['Magna', 'Sportz', 'Asta'], fuelTypes: ['Petrol'] },
    { brand: 'Hyundai', carType: 'Hatchback', model: 'Grand i10 Nios', variants: ['Era', 'Magna', 'Sportz'], fuelTypes: ['Petrol', 'CNG'] },
    { brand: 'Hyundai', carType: 'Sedan', model: 'Verna', variants: ['EX', 'S', 'SX'], fuelTypes: ['Petrol'] },
    { brand: 'Hyundai', carType: 'SUV', model: 'Creta', variants: ['EX', 'S', 'SX', 'SX(O)'], fuelTypes: ['Petrol', 'Diesel'] },
    { brand: 'Hyundai', carType: 'Compact SUV', model: 'Venue', variants: ['E', 'S', 'SX'], fuelTypes: ['Petrol', 'Diesel'] },

    { brand: 'Tata', carType: 'Hatchback', model: 'Altroz', variants: ['XE', 'XM', 'XZ'], fuelTypes: ['Petrol', 'Diesel', 'CNG'] },
    { brand: 'Tata', carType: 'Compact SUV', model: 'Nexon', variants: ['Smart', 'Pure', 'Creative'], fuelTypes: ['Petrol', 'Diesel', 'CNG'] },
    { brand: 'Tata', carType: 'Compact SUV', model: 'Punch', variants: ['Pure', 'Adventure', 'Creative'], fuelTypes: ['Petrol', 'CNG'] },
    { brand: 'Tata', carType: 'SUV', model: 'Harrier', variants: ['Smart', 'Pure', 'Adventure', 'Fearless'], fuelTypes: ['Diesel'] },
    { brand: 'Tata', carType: 'EV', model: 'Nexon EV', variants: ['Creative', 'Fearless', 'Empowered'], fuelTypes: ['EV'] },
    { brand: 'Tata', carType: 'EV', model: 'Tiago EV', variants: ['XE', 'XT', 'XZ+'], fuelTypes: ['EV'] },

    { brand: 'Mahindra', carType: 'SUV', model: 'XUV700', variants: ['MX', 'AX3', 'AX5', 'AX7'], fuelTypes: ['Petrol', 'Diesel'] },
    { brand: 'Mahindra', carType: 'SUV', model: 'Scorpio-N', variants: ['Z2', 'Z4', 'Z6', 'Z8'], fuelTypes: ['Petrol', 'Diesel'] },
    { brand: 'Mahindra', carType: 'SUV', model: 'Thar', variants: ['AX', 'LX'], fuelTypes: ['Petrol', 'Diesel'] },
    { brand: 'Mahindra', carType: 'Compact SUV', model: 'XUV 3XO', variants: ['MX1', 'MX2', 'AX5'], fuelTypes: ['Petrol', 'Diesel'] },

    { brand: 'Kia', carType: 'SUV', model: 'Seltos', variants: ['HTE', 'HTK', 'HTX', 'GTX+'], fuelTypes: ['Petrol', 'Diesel'] },
    { brand: 'Kia', carType: 'Compact SUV', model: 'Sonet', variants: ['HTE', 'HTK', 'HTX'], fuelTypes: ['Petrol', 'Diesel'] },
    { brand: 'Kia', carType: 'MUV', model: 'Carens', variants: ['Premium', 'Prestige', 'Luxury'], fuelTypes: ['Petrol', 'Diesel'] },

    { brand: 'Honda', carType: 'Sedan', model: 'City', variants: ['V', 'VX', 'ZX'], fuelTypes: ['Petrol', 'Hybrid'] },
    { brand: 'Honda', carType: 'Sedan', model: 'Amaze', variants: ['E', 'S', 'VX'], fuelTypes: ['Petrol'] },
    { brand: 'Honda', carType: 'SUV', model: 'Elevate', variants: ['SV', 'V', 'VX', 'ZX'], fuelTypes: ['Petrol'] },

    { brand: 'Toyota', carType: 'MUV', model: 'Innova Hycross', variants: ['GX', 'VX', 'ZX'], fuelTypes: ['Petrol', 'Hybrid'] },
    { brand: 'Toyota', carType: 'SUV', model: 'Fortuner', variants: ['4x2', '4x4', 'Legender'], fuelTypes: ['Petrol', 'Diesel'] },
    { brand: 'Toyota', carType: 'Sedan', model: 'Camry', variants: ['Hybrid'], fuelTypes: ['Hybrid'] },
  ]);

  // 15. Published CarModelInsurancePolicies
  await CarModelInsurancePolicy.create([
    {
      make: 'Hyundai',
      brand: 'Hyundai',
      carType: 'SUV',
      model: 'Creta',
      variant: 'SX',
      fuelType: 'Petrol',
      vehicleClass: 'SUV',
      planName: 'Comprehensive Shield Plan',
      coverageType: 'comprehensive',
      partnerSource: 'ACKO',
      quotedAmount: 11499,
      indicativePremiumMin: 10500,
      indicativePremiumMax: 13500,
      expectedCommission: 950,
      addOns: ['Zero Depreciation', 'Engine Protect', 'Roadside Assistance'],
      isPublished: true,
    },
    {
      make: 'Tata',
      brand: 'Tata',
      carType: 'EV',
      model: 'Nexon EV',
      variant: 'All Variants',
      fuelType: 'EV',
      vehicleClass: 'EV',
      planName: 'EV Battery & Zero-Dep Cover',
      coverageType: 'comprehensive',
      partnerSource: 'ACKO',
      quotedAmount: 13999,
      indicativePremiumMin: 12500,
      indicativePremiumMax: 16000,
      expectedCommission: 1100,
      addOns: ['Zero Depreciation', 'Battery Protect', 'Roadside Assistance'],
      isPublished: true,
    },
    {
      make: 'Maruti Suzuki',
      brand: 'Maruti Suzuki',
      carType: 'Hatchback',
      model: 'Swift',
      variant: 'VXi / ZXi',
      fuelType: 'Petrol',
      vehicleClass: 'Hatchback',
      planName: 'Smart Hatch Saver Plan',
      coverageType: 'comprehensive',
      partnerSource: 'ACKO',
      quotedAmount: 6499,
      indicativePremiumMin: 5800,
      indicativePremiumMax: 7900,
      expectedCommission: 600,
      addOns: ['Zero Depreciation', 'Roadside Assistance', 'PA Cover'],
      isPublished: true,
    },
    {
      make: 'Maruti Suzuki',
      brand: 'Maruti Suzuki',
      carType: 'Compact SUV',
      model: 'Brezza',
      variant: 'ZXi+',
      fuelType: 'Petrol',
      vehicleClass: 'Compact SUV',
      planName: 'Compact SUV Shield',
      coverageType: 'comprehensive',
      partnerSource: 'ACKO',
      quotedAmount: 9299,
      indicativePremiumMin: 8500,
      indicativePremiumMax: 11200,
      expectedCommission: 800,
      addOns: ['Zero Depreciation', 'Engine Protect', 'Consumables'],
      isPublished: true,
    },
    {
      make: 'Mahindra',
      brand: 'Mahindra',
      carType: 'SUV',
      model: 'XUV700',
      variant: 'AX5 / AX7',
      fuelType: 'Diesel',
      vehicleClass: 'SUV',
      planName: 'Flagship SUV Total Protect',
      coverageType: 'comprehensive',
      partnerSource: 'ICICI Lombard',
      quotedAmount: 18499,
      indicativePremiumMin: 16500,
      indicativePremiumMax: 21500,
      expectedCommission: 1450,
      addOns: ['Zero Depreciation', 'Return to Invoice', 'Engine Protect', 'Roadside Assistance'],
      isPublished: true,
    },
    {
      make: 'Kia',
      brand: 'Kia',
      carType: 'SUV',
      model: 'Seltos',
      variant: 'HTX',
      fuelType: 'Petrol',
      vehicleClass: 'SUV',
      planName: 'Seltos Zero-Dep Plus',
      coverageType: 'standalone_od',
      partnerSource: 'ACKO',
      quotedAmount: 8799,
      indicativePremiumMin: 7900,
      indicativePremiumMax: 10500,
      expectedCommission: 750,
      addOns: ['Zero Depreciation', 'Consumables', 'Roadside Assistance'],
      isPublished: true,
    },
    {
      make: 'Honda',
      brand: 'Honda',
      carType: 'Sedan',
      model: 'City',
      variant: 'VX / ZX',
      fuelType: 'Petrol',
      vehicleClass: 'Sedan',
      planName: 'Executive Sedan Cover',
      coverageType: 'comprehensive',
      partnerSource: 'HDFC Ergo',
      quotedAmount: 10999,
      indicativePremiumMin: 9800,
      indicativePremiumMax: 12800,
      expectedCommission: 900,
      addOns: ['Zero Depreciation', 'Engine Protect', 'Roadside Assistance'],
      isPublished: true,
    },
    {
      make: 'Toyota',
      brand: 'Toyota',
      carType: 'MUV',
      model: 'Innova Hycross',
      variant: 'VX Hybrid',
      fuelType: 'Hybrid',
      vehicleClass: 'MUV',
      planName: 'Hybrid MUV Complete Care',
      coverageType: 'comprehensive',
      partnerSource: 'ACKO',
      quotedAmount: 19999,
      indicativePremiumMin: 18000,
      indicativePremiumMax: 23500,
      expectedCommission: 1550,
      addOns: ['Zero Depreciation', 'Return to Invoice', 'Battery Protect', 'Roadside Assistance'],
      isPublished: true,
    },
  ]);

  // 16. Multi-Insurer InsuranceCatalogPlan Seed
  await InsuranceCatalogPlan.create([
    {
      planCode: 'INS-PLAN-001',
      insurerName: 'ACKO',
      insurerLogoUrl: 'https://cdn.simpleicons.org/acko/0F294A',
      planBannerUrl: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=600&q=75',
      planTitle: 'Zero-Depreciation Comprehensive',
      planCategory: 'zero_dep',
      brand: 'Hyundai',
      carType: 'SUV',
      model: 'Creta',
      fuelType: 'Petrol',
      indicativeAmount: 11499,
      idvNote: 'IDV up to ₹11.5L • Cashless at 5,000+ garages',
      includedAddOns: ['Zero Depreciation', 'Engine Protect', 'Roadside Assistance'],
      highlights: ['100% Bumper-to-Bumper Cover', '24x7 Roadside Assistance', 'Instant Digital Policy'],
      isActive: true,
      showOnLanding: true,
      createdBy: insuranceSup._id,
    },
    {
      planCode: 'INS-PLAN-002',
      insurerName: 'ICICI Lombard',
      insurerLogoUrl: 'https://cdn.simpleicons.org/icicibank/0F294A',
      planBannerUrl: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=600&q=75',
      planTitle: 'Comprehensive Plus Shield',
      planCategory: 'comprehensive',
      brand: 'Maruti Suzuki',
      carType: 'Hatchback',
      model: 'Swift',
      fuelType: 'Petrol',
      indicativeAmount: 6499,
      idvNote: 'IDV up to ₹6.2L • Garage Cashless Network',
      includedAddOns: ['Zero Depreciation', 'Consumables', 'PA Cover'],
      highlights: ['Zero Paperwork Renewal', 'Consumables Included', 'Fast Cashless Claims'],
      isActive: true,
      showOnLanding: true,
      createdBy: insuranceSup._id,
    },
    {
      planCode: 'INS-PLAN-003',
      insurerName: 'HDFC ERGO',
      insurerLogoUrl: 'https://cdn.simpleicons.org/hdfcbank/0F294A',
      planBannerUrl: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&q=75',
      planTitle: 'EV Shield Comprehensive',
      planCategory: 'ev_shield',
      brand: 'Tata',
      carType: 'EV',
      model: 'Nexon EV',
      fuelType: 'EV',
      indicativeAmount: 13999,
      idvNote: 'Includes High-Voltage Battery & Charger Cover',
      includedAddOns: ['Zero Depreciation', 'Battery Protect', 'Roadside Assistance'],
      highlights: ['EV Battery & Motor Cover', 'Charger Cable Protection', 'Flatbed EV Towing'],
      isActive: true,
      showOnLanding: true,
      createdBy: insuranceSup._id,
    },
    {
      planCode: 'INS-PLAN-004',
      insurerName: 'Bajaj Allianz',
      insurerLogoUrl: 'https://cdn.simpleicons.org/bajajfinserv/0F294A',
      planBannerUrl: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=600&q=75',
      planTitle: 'Flagship SUV Total Protect',
      planCategory: 'comprehensive',
      brand: 'Mahindra',
      carType: 'SUV',
      model: 'XUV700',
      fuelType: 'Diesel',
      indicativeAmount: 18499,
      idvNote: 'IDV up to ₹19.5L • Return to Invoice Included',
      includedAddOns: ['Zero Depreciation', 'Return to Invoice', 'Engine Protect'],
      highlights: ['Return to Invoice Cover', 'Hydrostatic Lock Engine Cover', 'Priority Claim Desk'],
      isActive: true,
      showOnLanding: true,
      createdBy: insuranceSup._id,
    },
    {
      planCode: 'INS-PLAN-005',
      insurerName: 'ACKO',
      insurerLogoUrl: 'https://cdn.simpleicons.org/acko/0F294A',
      planBannerUrl: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=600&q=75',
      planTitle: 'Standalone Own-Damage Saver',
      planCategory: 'standalone_od',
      brand: 'Honda',
      carType: 'Sedan',
      model: 'City',
      fuelType: 'Petrol',
      indicativeAmount: 8299,
      idvNote: 'For cars with active Third-Party policy',
      includedAddOns: ['Zero Depreciation', 'Roadside Assistance'],
      highlights: ['Pairs with Existing TP Policy', 'NCB Transfer Supported', 'Zero Inspection Renewal'],
      isActive: true,
      showOnLanding: true,
      createdBy: insuranceSup._id,
    },
    {
      planCode: 'INS-PLAN-006',
      insurerName: 'ICICI Lombard',
      insurerLogoUrl: 'https://cdn.simpleicons.org/icicibank/0F294A',
      planBannerUrl: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=600&q=75',
      planTitle: 'Third-Party Liability Standard',
      planCategory: 'third_party',
      brand: 'All Brands',
      carType: 'All Types',
      model: 'All Models',
      fuelType: 'All Fuels',
      indicativeAmount: 3416,
      idvNote: 'IRDAI Mandatory Third-Party Cover',
      includedAddOns: ['PA Cover'],
      highlights: ['Mandatory Legal Compliance', '₹15L Owner-Driver PA', 'Instant Policy Copy'],
      isActive: true,
      showOnLanding: true,
      createdBy: insuranceSup._id,
    },
  ]);

  // 17. MasterPaymentLedger Seed
  const twoDaysAgo = new Date(now - 2 * 24 * 60 * 60 * 1000);
  const threeDaysAgo = new Date(now - 3 * 24 * 60 * 60 * 1000);
  const twoDaysFromNow = new Date(now + 2 * 24 * 60 * 60 * 1000);

  await MasterPaymentLedger.create([
    {
      txnCode: 'TXN-2026-0001',
      direction: 'credit',
      category: 'service_booking',
      referenceType: 'ServiceBookings',
      referenceId: booking1._id,
      referenceCode: 'FIC-1042',
      userId: customer._id,
      userRole: 'customer',
      franchiseId: franchise1._id,
      grossAmount: 948,
      royaltyAmount: 142,
      netAmount: 806,
      gatewayOrBankRef: 'PAY_FIC_99812',
      settlementStatus: 'collected_in_fic',
      notes: 'Customer payment collected in FIC Central Account',
    },
    {
      txnCode: 'TXN-2026-0002',
      direction: 'credit',
      category: 'service_booking',
      referenceType: 'ServiceBookings',
      referenceId: booking3._id,
      referenceCode: 'FIC-1035',
      userId: customer._id,
      userRole: 'customer',
      franchiseId: franchise1._id,
      grossAmount: 1199,
      royaltyAmount: 180,
      netAmount: 1019,
      gatewayOrBankRef: 'PAY_FIC_99750',
      settlementStatus: 'ready_for_dispatch',
      deliveredAt: threeDaysAgo,
      eligibleDispatchAt: new Date(now - 60 * 60 * 1000),
      notes: '3-day holding window completed; ready for franchise dispatch',
    },
    {
      txnCode: 'TXN-2026-0003',
      direction: 'credit',
      category: 'service_booking',
      referenceType: 'ServiceBookings',
      referenceId: booking2._id,
      referenceCode: 'FIC-1037',
      userId: customer._id,
      userRole: 'customer',
      franchiseId: franchise1._id,
      grossAmount: 2499,
      royaltyAmount: 375,
      netAmount: 2124,
      gatewayOrBankRef: 'PAY_FIC_99801',
      settlementStatus: 'holding_window',
      deliveredAt: new Date(now - 24 * 60 * 60 * 1000),
      eligibleDispatchAt: twoDaysFromNow,
      notes: 'In T+3 day holding window before franchise dispatch',
    },
    {
      txnCode: 'TXN-2026-0004',
      direction: 'credit',
      category: 'procurement_order',
      referenceType: 'StoreOrders',
      referenceCode: 'ORD-2026-101',
      userId: franchiseOwner1._id,
      userRole: 'franchise_owner',
      franchiseId: franchise1._id,
      grossAmount: 4800,
      royaltyAmount: 0,
      netAmount: 4800,
      gatewayOrBankRef: 'UTR9988112233',
      settlementStatus: 'collected_in_fic',
      notes: 'Franchise procurement store order inflow',
    },
    {
      txnCode: 'TXN-2026-0005',
      direction: 'debit',
      category: 'franchise_dispatch',
      referenceType: 'PaymentsAndRoyalty',
      referenceCode: 'FIC-1020',
      userId: franchiseOwner1._id,
      userRole: 'franchise_owner',
      franchiseId: franchise1._id,
      grossAmount: 3200,
      royaltyAmount: 480,
      netAmount: 2720,
      gatewayOrBankRef: 'HDFC-UTR-881920',
      settlementStatus: 'dispatched',
      deliveredAt: threeDaysAgo,
      eligibleDispatchAt: twoDaysAgo,
      dispatchedAt: new Date(now - 12 * 60 * 60 * 1000),
      dispatchedBy: admin._id,
      notes: 'Franchise payout dispatched after holding window',
    },
  ]);

  console.log('[SEED] FIC CCCP database seeded successfully.');
}
