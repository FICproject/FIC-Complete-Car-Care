import express from 'express';
import { ServiceCatalog } from '../models/ServiceCatalog.js';
import { Pincode } from '../models/Pincode.js';
import { Franchise } from '../models/Franchise.js';
import { Vehicle } from '../models/Vehicle.js';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { Estimate } from '../models/Estimate.js';
import { PaymentAndRoyalty } from '../models/PaymentAndRoyalty.js';
import { SupervisorReport } from '../models/SupervisorReport.js';
import { ok, fail, verifyJWT, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Public catalog & pincode franchise search
router.get('/public/catalog', async (req, res) => {
  try {
    const services = await ServiceCatalog.find({ isActive: true }).sort({ basePrice: 1 });
    return ok(res, 'Service catalog fetched', services);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/public/franchises-by-pincode', async (req, res) => {
  try {
    const { pincode, mode, category } = req.query;
    if (!pincode) return fail(res, '6-digit pincode is required');

    const pinDoc = await Pincode.findOne({ pincode: pincode.trim(), isActive: true }).populate('mappedFranchises.franchiseId');
    if (!pinDoc) return ok(res, 'No active franchises found in this pincode', []);

    const eligible = pinDoc.mappedFranchises
      .filter((m) => m.franchiseId && m.franchiseId.kycStatus === 'verified')
      .filter((m) => !mode || m.allowedModes.includes(mode))
      .filter((m) => !category || m.authorizedCategories.includes(category))
      .map((m) => m.franchiseId);

    return ok(res, 'Eligible franchises fetched', eligible);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Protected routes
router.use(verifyJWT);

// Vehicles (My Garage)
router.get('/vehicles', async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ ownerId: req.user._id }).sort({ createdAt: -1 });
    return ok(res, 'Vehicles fetched', vehicles);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/vehicles', async (req, res) => {
  try {
    const vehicle = await Vehicle.create({ ...req.body, ownerId: req.user._id });
    return ok(res, 'Vehicle added to My Garage', vehicle, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Bookings
router.get('/bookings', async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'customer') filter = { customerId: req.user._id };
    else if (req.user.role === 'franchise_owner') filter = { franchiseId: req.user.franchiseId };
    else if (req.user.role === 'technician') filter = { assignedTechId: req.user._id };

    const bookings = await ServiceBooking.find(filter)
      .populate('customerId', 'name phone')
      .populate('franchiseId', 'garageName franchiseCode pincode address')
      .populate('assignedTechId', 'name phone')
      .sort({ createdAt: -1 });

    const bookingIds = bookings.map((b) => b._id);
    const estimates = await Estimate.find({ bookingId: { $in: bookingIds } });

    return ok(res, 'Bookings fetched', { bookings, estimates });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/bookings', authorizeRoles('customer'), async (req, res) => {
  try {
    const { vehicleId, servicePincode, serviceAddress, serviceMode, franchiseId, serviceId, scheduledDate, timeSlot } = req.body;
    const [vehicle, franchise, service] = await Promise.all([
      Vehicle.findById(vehicleId),
      Franchise.findById(franchiseId),
      ServiceCatalog.findById(serviceId),
    ]);

    if (!vehicle || !franchise || !service) return fail(res, 'Invalid vehicle, franchise, or service selection', 404);

    const price = service.basePrice + (serviceMode === 'doorstep' ? (service.doorstepCharge || 0) : 0);
    const count = await ServiceBooking.countDocuments();
    const bookingCode = `FIC-${1045 + count}`;
    const slaDeadline = new Date(Date.now() + (service.estimatedDurationMins || 90) * 60 * 1000);

    const booking = await ServiceBooking.create({
      bookingCode,
      customerId: req.user._id,
      vehicleId: vehicle._id,
      vehicleSnapshot: {
        registrationNumber: vehicle.registrationNumber,
        make: vehicle.make,
        model: vehicle.model,
        fuelType: vehicle.fuelType,
        year: vehicle.year,
      },
      servicePincode,
      serviceAddress: serviceAddress || '',
      serviceMode,
      franchiseId: franchise._id,
      servicePackage: {
        serviceId: service._id,
        serviceName: service.serviceName,
        categoryName: service.categoryName,
      },
      price,
      scheduledDate,
      timeSlot,
      status: 'booked',
      slaDeadline,
    });

    const royaltyPct = franchise.royaltyRule?.type === 'percentage' ? (franchise.royaltyRule.value || 15) : 15;
    const companyRoyalty = Math.round((price * royaltyPct) / 100);
    await PaymentAndRoyalty.create({
      bookingId: booking._id,
      franchiseId: franchise._id,
      idempotencyKey: `idem_${bookingCode}_${Date.now()}`,
      amount: price,
      providerRef: `PAY_${bookingCode}`,
      paymentStatus: 'paid',
      royaltyBreakdown: {
        grossAmount: price,
        netCollections: price,
        companyRoyalty,
        franchisePayable: price - companyRoyalty,
      },
      settlementStatus: 'pending_completion',
    });

    return ok(res, 'Booking confirmed and locked to selected franchise', booking, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/assign', authorizeRoles('franchise_owner'), async (req, res) => {
  try {
    const { technicianId } = req.body;
    const booking = await ServiceBooking.findOneAndUpdate(
      { _id: req.params.id, franchiseId: req.user.franchiseId },
      { assignedTechId: technicianId, status: 'assigned' },
      { new: true }
    );
    if (!booking) return fail(res, 'Booking not found for your franchise', 404);
    return ok(res, 'Technician assigned', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/start', authorizeRoles('technician'), async (req, res) => {
  try {
    const { beforePhotoUrl } = req.body;
    const booking = await ServiceBooking.findOneAndUpdate(
      { _id: req.params.id, assignedTechId: req.user._id },
      {
        beforePhotoUrl: beforePhotoUrl || 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=600&q=80',
        status: 'in_progress',
        startedAt: new Date(),
      },
      { new: true }
    );
    if (!booking) return fail(res, 'Booking not found', 404);
    return ok(res, 'Job started with Before photo', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/bookings/:id/estimates', authorizeRoles('technician'), async (req, res) => {
  try {
    const { lineItems } = req.body;
    const totalAmount = (lineItems || []).reduce((s, i) => s + Number(i.amount || 0), 0);
    const existingCount = await Estimate.countDocuments({ bookingId: req.params.id });
    const estimate = await Estimate.create({
      bookingId: req.params.id,
      submittedBy: req.user._id,
      version: existingCount + 1,
      lineItems,
      totalAmount,
      customerDecision: 'pending',
    });
    return ok(res, 'Extra work estimate submitted to customer', estimate, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/estimates/:estId/decision', authorizeRoles('customer'), async (req, res) => {
  try {
    const { customerDecision } = req.body;
    const estimate = await Estimate.findByIdAndUpdate(
      req.params.estId,
      { customerDecision, decidedAt: new Date() },
      { new: true }
    );
    return ok(res, `Estimate ${customerDecision}`, estimate);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/submit-qc', authorizeRoles('technician'), async (req, res) => {
  try {
    const { afterPhotoUrl, qcChecklist } = req.body;
    const booking = await ServiceBooking.findOneAndUpdate(
      { _id: req.params.id, assignedTechId: req.user._id },
      {
        afterPhotoUrl: afterPhotoUrl || 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=600&q=80',
        qcChecklist: qcChecklist || { exteriorWash: true, interiorVac: true, glassMirrors: true, tyresWheels: true, zeroScratches: true },
        status: 'qc_pending',
      },
      { new: true }
    );
    if (!booking) return fail(res, 'Booking not found', 404);
    return ok(res, 'Submitted for Service Supervisor QC', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/qc-review', authorizeRoles('service_sup'), async (req, res) => {
  try {
    const { decision, serviceSupRemarks } = req.body;
    const booking = await ServiceBooking.findById(req.params.id);
    if (!booking) return fail(res, 'Booking not found', 404);

    if (decision === 'reject') {
      booking.status = 'rework_required';
      booking.reworkCount += 1;
      booking.serviceSupRemarks = serviceSupRemarks || 'Please rework and re-upload After photo.';
    } else {
      booking.status = 'completed';
      booking.completedAt = new Date();
      booking.serviceSupRemarks = serviceSupRemarks || 'QC Approved';
    }
    await booking.save();
    return ok(res, `QC ${decision === 'reject' ? 'rejected for rework' : 'approved'}`, booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/deliver', authorizeRoles('franchise_owner'), async (req, res) => {
  try {
    const booking = await ServiceBooking.findOneAndUpdate(
      { _id: req.params.id, franchiseId: req.user.franchiseId },
      { status: 'delivered', deliveredAt: new Date() },
      { new: true }
    );
    if (!booking) return fail(res, 'Booking not found', 404);

    await PaymentAndRoyalty.findOneAndUpdate(
      { bookingId: booking._id },
      { settlementStatus: 'ready_for_payout' }
    );
    return ok(res, 'Vehicle handed over & settlement queued', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Supervisor Escalation Reports
router.get('/reports', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const reports = await SupervisorReport.find().populate('submittedBy', 'name').sort({ createdAt: -1 });
    return ok(res, 'Reports fetched', reports);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/reports', authorizeRoles('service_sup'), async (req, res) => {
  try {
    const count = await SupervisorReport.countDocuments();
    const report = await SupervisorReport.create({
      ...req.body,
      reportCode: `ESC-${102 + count}`,
      submittedBy: req.user._id,
      supervisorRole: 'service_sup',
    });
    return ok(res, 'Escalation reported to Main Admin', report, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/reports/:id', authorizeRoles('admin'), async (req, res) => {
  try {
    const { status, adminDirective } = req.body;
    const updated = await SupervisorReport.findByIdAndUpdate(
      req.params.id,
      { status: status || 'resolved', adminDirective, resolvedAt: new Date() },
      { new: true }
    );
    return ok(res, 'Escalation resolved', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
