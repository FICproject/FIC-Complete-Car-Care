import express from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { ServiceCatalog } from '../models/ServiceCatalog.js';
import { Pincode } from '../models/Pincode.js';
import { Franchise } from '../models/Franchise.js';
import { Vehicle } from '../models/Vehicle.js';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { Estimate } from '../models/Estimate.js';
import { PaymentAndRoyalty } from '../models/PaymentAndRoyalty.js';
import { SupervisorReport } from '../models/SupervisorReport.js';
import { DailySupervisorReport } from '../models/DailySupervisorReport.js';
import { MasterPaymentLedger } from '../models/MasterPaymentLedger.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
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

router.get('/public/service-centers', async (req, res) => {
  try {
    const pincode = String(req.query.pincode || '').trim();
    const city = String(req.query.city || '').trim().toLowerCase();
    const franchises = await Franchise.find({ kycStatus: 'verified', isActive: { $ne: false } })
      .sort({ createdAt: -1 })
      .lean();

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
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/public/franchises-by-pincode', async (req, res) => {
  try {
    const { pincode, mode, category } = req.query;
    const cleanPin = String(pincode || '').trim();

    const franchises = await Franchise.find({ kycStatus: 'verified', isActive: { $ne: false } }).lean();
    const filtered = franchises.filter((f) => {
      if (mode && Array.isArray(f.supportedModes) && f.supportedModes.length > 0 && !f.supportedModes.includes(mode)) {
        return false;
      }
      if (category && Array.isArray(f.authorizedServices) && f.authorizedServices.length > 0 && !f.authorizedServices.includes(category)) {
        return false;
      }
      return true;
    });

    if (cleanPin) {
      const exact = filtered.filter(
        (f) => String(f.pincode || '').trim() === cleanPin || (f.approvedPincodes || []).map((p) => String(p).trim()).includes(cleanPin)
      );
      if (exact.length > 0) return ok(res, 'Eligible franchises fetched', exact);

      const targetNum = Number(cleanPin);
      filtered.sort((a, b) => Math.abs(Number(a.pincode || 0) - targetNum) - Math.abs(Number(b.pincode || 0) - targetNum));
    }

    return ok(res, 'Eligible franchises fetched', filtered);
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

function pickVehicleFields(body = {}) {
  const allowed = ['registrationNumber', 'make', 'model', 'variant', 'fuelType', 'year', 'color', 'odometerKm', 'insuranceExpiry', 'pucExpiry', 'chassisNumber', 'engineNumber', 'isDefault', 'notes'];
  const out = {};
  for (const key of allowed) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  return out;
}

router.post('/vehicles', async (req, res) => {
  try {
    const vehicle = await Vehicle.create({ ...pickVehicleFields(req.body), ownerId: req.user._id });
    return ok(res, 'Vehicle added to My Garage', vehicle, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/vehicles/:id', async (req, res) => {
  try {
    const updated = await Vehicle.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user._id },
      { $set: pickVehicleFields(req.body) },
      { new: true }
    );
    if (!updated) return fail(res, 'Vehicle not found', 404);
    return ok(res, 'Vehicle updated', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.delete('/vehicles/:id', async (req, res) => {
  try {
    const deleted = await Vehicle.findOneAndDelete({ _id: req.params.id, ownerId: req.user._id });
    if (!deleted) return fail(res, 'Vehicle not found', 404);
    return ok(res, 'Vehicle deleted', { id: req.params.id });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.delete('/bookings/:id', async (req, res) => {
  try {
    const deleted = await ServiceBooking.findOneAndDelete({
      _id: req.params.id,
      customerId: req.user._id,
    });
    if (!deleted) return fail(res, 'Booking not found', 404);
    return ok(res, 'Booking deleted', { id: req.params.id });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Bookings
router.get('/bookings', async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'customer') filter = { customerId: req.user._id };
    else if (req.user.role === 'franchise_owner') {
      let fId = req.user.franchiseId;
      if (!fId) {
        const owned = await Franchise.findOne({ ownerId: req.user._id }).select('_id');
        fId = owned?._id;
      }
      filter = fId ? { franchiseId: fId } : { _id: null };
    }
    else if (req.user.role === 'technician') {
      filter = {
        $or: [
          { assignedTechId: req.user._id },
          ...(req.user.name ? [{ assignedTechName: req.user.name }] : []),
        ],
      };
    }

    const bookings = await ServiceBooking.find(filter)
      .populate('customerId', 'name phone')
      .populate('franchiseId', 'garageName franchiseCode pincode address')
      .populate('assignedTechId', 'name phone employeeCode techCode')
      .sort({ createdAt: -1 });

    const bookingIds = bookings.map((b) => b._id);
    const estimates = await Estimate.find({ bookingId: { $in: bookingIds } });

    return ok(res, 'Bookings fetched', { bookings, estimates });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Create pending booking + advance payment order (mandatory before confirmation)
router.post('/bookings/create-payment-order', authorizeRoles('customer'), async (req, res) => {
  try {
    const { vehicleId, servicePincode, serviceAddress, serviceMode, franchiseId, serviceId, scheduledDate, timeSlot, serviceName, services, serviceImage, serviceEstimate, gstAmount, totalAmount, advancePaid, balanceDue, paymentMethod, paymentStatus } = req.body;
    const [vehicle, franchise] = await Promise.all([
      Vehicle.findById(vehicleId),
      Franchise.findById(franchiseId),
    ]);
    let service = null;
    if (serviceId && /^[0-9a-fA-F]{24}$/.test(String(serviceId))) {
      service = await ServiceCatalog.findById(serviceId);
      if (!service) {
        const { FranchiseService } = await import('../models/FranchiseService.js');
        service = await FranchiseService.findById(serviceId);
      }
    }

    if (!vehicle || !franchise || !service) return fail(res, 'Invalid vehicle, franchise, or service selection', 404);
    if (String(vehicle.ownerId) !== String(req.user._id)) return fail(res, 'Unauthorized vehicle selection', 403);

    // Prevent double booking of unavailable slots
    const slotConflict = await ServiceBooking.findOne({
      franchiseId: franchise._id,
      scheduledDate,
      timeSlot,
      status: { $nin: ['cancelled', 'awaiting_payment'] },
    }).lean();
    if (slotConflict) {
      return fail(res, 'Selected time slot is already booked. Please choose another slot.', 409);
    }

    const baseServicePrice = Number(service.basePrice ?? service.price ?? 0);
    const doorstepFee = serviceMode === 'doorstep' ? Number(service.doorstepCharge || 0) : 0;
    const computedTotal = Math.max(0, baseServicePrice + doorstepFee);
    const advanceAmount = Math.max(100, Math.round(computedTotal * 0.25));
    const remainingBalance = Math.max(0, computedTotal - advanceAmount);
    const count = await ServiceBooking.countDocuments();
    const bookingCode = `FIC-${1045 + count}`;
    let orderId = `ORD_${bookingCode}_${Date.now()}`;
    let razorpayOrderId = '';
    const amountPaise = Math.round(advanceAmount * 100);

    if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
      const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: bookingCode,
          notes: { bookingCode, customerId: String(req.user._id), franchiseId: String(franchise._id) },
        }),
      });
      const rzpJson = await rzpRes.json().catch(() => null);
      if (!rzpRes.ok || !rzpJson?.id) {
        return fail(res, rzpJson?.error?.description || 'Failed to create Razorpay payment order', 502);
      }
      razorpayOrderId = rzpJson.id;
      orderId = rzpJson.id;
    }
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
        serviceName: serviceName || service.serviceName,
        categoryName: service.categoryName,
      },
      serviceName: serviceName || service.serviceName || '',
      services: Array.isArray(services) ? services : [],
      serviceImage: serviceImage || '',
      price: computedTotal,
      scheduledDate,
      timeSlot,
      status: 'awaiting_payment',
      slaDeadline,
    });

    const royaltyPct = franchise.royaltyRule?.type === 'percentage' ? (franchise.royaltyRule.value || 15) : 15;
    const companyRoyalty = Math.round((computedTotal * royaltyPct) / 100);
    await PaymentAndRoyalty.create({
      bookingId: booking._id,
      franchiseId: franchise._id,
      idempotencyKey: orderId,
      amount: advanceAmount,
      providerRef: orderId,
      paymentStatus: 'pending',
      royaltyBreakdown: {
        grossAmount: computedTotal,
        netCollections: advanceAmount,
        companyRoyalty,
        franchisePayable: computedTotal - companyRoyalty,
      },
      settlementStatus: 'pending_completion',
    });

    return ok(res, 'Payment order created. Complete advance payment to confirm booking.', {
      booking,
      orderId,
      razorpayOrderId,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
      amountPaise,
      totalAmount: computedTotal,
      advanceAmount,
      remainingBalance,
    }, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Verify advance payment & confirm booking
router.post('/bookings/:id/verify-advance-payment', authorizeRoles('customer'), async (req, res) => {
  try {
    const { orderId, transactionId, paidAmount, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    const booking = await ServiceBooking.findOne({ _id: req.params.id, customerId: req.user._id });
    if (!booking) return fail(res, 'Booking not found', 404);

    if (booking.status === 'booked') {
      return ok(res, 'Booking already confirmed', booking);
    }

    const payment = await PaymentAndRoyalty.findOne({ bookingId: booking._id });
    const effectiveOrderId = razorpay_order_id || orderId;
    if (!payment || (effectiveOrderId && payment.providerRef !== effectiveOrderId)) {
      return fail(res, 'Invalid payment order reference', 400);
    }

    if (process.env.RAZORPAY_KEY_SECRET) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return fail(res, 'Razorpay payment signature verification fields are required', 400);
      }
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');
      const expectedBuf = Buffer.from(expectedSig, 'hex');
      const receivedBuf = Buffer.from(String(razorpay_signature), 'hex');
      if (expectedBuf.length !== receivedBuf.length || !crypto.timingSafeEqual(expectedBuf, receivedBuf)) {
        return fail(res, 'Invalid Razorpay payment signature', 400);
      }
    }

    if (paidAmount !== undefined && Number(paidAmount) < Number(payment.amount)) {
      return fail(res, 'Paid amount does not match required advance payment', 400);
    }

    payment.paymentStatus = 'paid';
    if (razorpay_payment_id || transactionId) {
      payment.providerRef = razorpay_payment_id || transactionId;
    }
    await payment.save();

    booking.status = 'booked';
    await booking.save();

    const fr = booking.franchiseId ? await Franchise.findById(booking.franchiseId).lean() : null;
    const advTxnCode = `TXN-2026-${String(booking.bookingCode || booking._id).replace(/^FIC-/i, '')}-ADV`;
    await MasterPaymentLedger.create({
      transactionCode: advTxnCode,
      direction: 'credit',
      module: 'service_booking',
      referenceId: booking._id,
      referenceCode: `${booking.bookingCode || ''} • 25% Advance`,
      counterpartyName: fr?.garageName || 'CCCP Hub',
      franchiseId: booking.franchiseId || null,
      grossAmount: Number(payment.amount || 0),
      royaltyAmount: 0,
      netAmount: Number(payment.amount || 0),
      status: 'collected_in_fic',
    }).catch(() => {});

    return ok(res, 'Advance payment verified and booking confirmed', {
      booking,
      transactionId: payment.providerRef,
      advancePaid: payment.amount,
      remainingBalance: Math.max(0, booking.price - payment.amount),
    });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Pay remaining balance after service completion
router.post('/bookings/:id/pay-remaining', authorizeRoles('customer'), async (req, res) => {
  try {
    const { transactionId, paidAmount, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    const booking = await ServiceBooking.findOne({ _id: req.params.id, customerId: req.user._id });
    if (!booking) return fail(res, 'Booking not found', 404);

    if (process.env.RAZORPAY_KEY_SECRET) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return fail(res, 'Verified payment gateway signature is required', 400);
      }
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');
      const expectedBuf = Buffer.from(expectedSig, 'hex');
      const receivedBuf = Buffer.from(String(razorpay_signature), 'hex');
      if (expectedBuf.length !== receivedBuf.length || !crypto.timingSafeEqual(expectedBuf, receivedBuf)) {
        return fail(res, 'Invalid payment signature', 400);
      }
    }

    const payment = await PaymentAndRoyalty.findOne({ bookingId: booking._id });
    const remaining = Math.max(0, booking.price - (payment?.amount || 0));
    if (paidAmount !== undefined && Number(paidAmount) < remaining) {
      return fail(res, 'Paid amount does not match remaining balance', 400);
    }

    if (payment) {
      payment.amount = booking.price;
      payment.paymentStatus = 'paid';
      if (razorpay_payment_id || transactionId) payment.providerRef = razorpay_payment_id || transactionId;
      await payment.save();
    }

    const fr = booking.franchiseId ? await Franchise.findById(booking.franchiseId).lean() : null;
    const balTxnCode = `TXN-2026-${String(booking.bookingCode || booking._id).replace(/^FIC-/i, '')}-BAL`;
    const royaltyAmt = Math.round((remaining * 15) / 100);
    await MasterPaymentLedger.create({
      transactionCode: balTxnCode,
      direction: 'credit',
      module: 'service_booking',
      referenceId: booking._id,
      referenceCode: `${booking.bookingCode || ''} • 75% Balance`,
      counterpartyName: fr?.garageName || 'CCCP Hub',
      franchiseId: booking.franchiseId || null,
      grossAmount: remaining,
      royaltyAmount: royaltyAmt,
      netAmount: Math.max(0, remaining - royaltyAmt),
      status: 'holding_window',
    }).catch(() => {});

    return ok(res, 'Final balance payment verified', {
      booking,
      remainingBalance: 0,
      paymentStatus: 'paid',
    });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/bookings', authorizeRoles('customer'), async (req, res) => {
  try {
    const { vehicleId, servicePincode, serviceAddress, serviceMode, franchiseId, serviceId, scheduledDate, timeSlot, serviceName, services, serviceImage, serviceEstimate, gstAmount, totalAmount, advancePaid, balanceDue, paymentMethod, paymentStatus } = req.body;
    const [vehicle, franchise] = await Promise.all([
      Vehicle.findById(vehicleId),
      Franchise.findById(franchiseId),
    ]);
    let service = null;
    if (serviceId && /^[0-9a-fA-F]{24}$/.test(String(serviceId))) {
      service = await ServiceCatalog.findById(serviceId);
      if (!service) {
        const { FranchiseService } = await import('../models/FranchiseService.js');
        service = await FranchiseService.findById(serviceId);
      }
    }

    if (!vehicle || !franchise || !service) return fail(res, 'Invalid vehicle, franchise, or service selection', 404);
    if (String(vehicle.ownerId) !== String(req.user._id)) return fail(res, 'Unauthorized vehicle selection', 403);

    const est = Math.max(0, Number(service.basePrice ?? service.price ?? 0));
    const doorstepFee = serviceMode === 'doorstep' ? Number(service.doorstepCharge || 0) : 0;
    const gst = Math.round(est * 0.18);
    const price = est + doorstepFee + gst;
    const adv = 0;
    const bal = price;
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
        serviceName: serviceName || service.serviceName,
        categoryName: service.categoryName,
      },
      serviceName: serviceName || service.serviceName || '',
      services: Array.isArray(services) ? services : [],
      serviceImage: serviceImage || '',
      price,
      serviceEstimate: est,
      gstAmount: gst,
      totalAmount: price,
      advancePaid: adv,
      balanceDue: bal,
      paymentMethod: paymentMethod || 'UPI',
      paymentStatus: 'Pending',
      scheduledDate,
      timeSlot,
      status: 'awaiting_payment',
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
      paymentStatus: 'pending',
      royaltyBreakdown: {
        grossAmount: price,
        netCollections: 0,
        companyRoyalty,
        franchisePayable: price - companyRoyalty,
      },
      settlementStatus: 'pending_completion',
    });

    return ok(res, 'Booking created and locked to selected franchise', booking, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id', authorizeRoles('customer'), async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { $or: [{ bookingCode: id }, { bookingId: id }] };
    const booking = await ServiceBooking.findOne(query);
    if (!booking) return fail(res, 'Booking not found', 404);
    if (String(booking.customerId) !== String(req.user._id)) return fail(res, 'Unauthorized', 403);
    const { paymentMethod, serviceAddress } = req.body || {};
    const protectedPaymentFields = ['advancePaid', 'paidAmount', 'balanceDue', 'remainingAmount', 'paymentStatus', 'transactionId', 'finalPaidAt'];
    if (protectedPaymentFields.some((field) => req.body?.[field] !== undefined)) {
      return fail(res, 'Payment fields can only be updated through verified payment endpoints', 403);
    }
    if (paymentMethod && ['UPI', 'Card', 'Net Banking', 'Cash'].includes(paymentMethod)) {
      booking.paymentMethod = paymentMethod;
    }
    if (typeof serviceAddress === 'string') {
      booking.serviceAddress = serviceAddress.trim().slice(0, 300);
    }
    await booking.save();
    return ok(res, 'Booking updated', booking);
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
    const booking = await ServiceBooking.findOne({ _id: req.params.id, assignedTechId: req.user._id }).select('_id');
    if (!booking) return fail(res, 'Booking not assigned to you', 403);
    const { lineItems } = req.body;
    const safeItems = Array.isArray(lineItems)
      ? lineItems.map((i) => ({ label: String(i.label || i.name || '').trim().slice(0, 120), amount: Math.max(0, Number(i.amount || 0)) }))
      : [];
    const totalAmount = safeItems.reduce((s, i) => s + i.amount, 0);
    const existingCount = await Estimate.countDocuments({ bookingId: booking._id });
    const estimate = await Estimate.create({
      bookingId: booking._id,
      submittedBy: req.user._id,
      version: existingCount + 1,
      lineItems: safeItems,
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
    const { customerDecision } = req.body || {};
    if (!['approved', 'rejected'].includes(customerDecision)) {
      return fail(res, 'Decision must be approved or rejected', 400);
    }
    const booking = await ServiceBooking.findOne({ _id: req.params.id, customerId: req.user._id }).select('_id');
    if (!booking) return fail(res, 'Booking not found', 404);
    const estimate = await Estimate.findOneAndUpdate(
      { _id: req.params.estId, bookingId: booking._id },
      { customerDecision, decidedAt: new Date() },
      { new: true }
    );
    if (!estimate) return fail(res, 'Estimate not found', 404);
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
        status: 'completed',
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

    const settings = await PlatformSettings.findOne({ singletonKey: 'global_config' });
    const holdDays = settings?.settlementHoldDays || 3;
    const deliveredAt = new Date();
    const eligibleDispatchAt = new Date(deliveredAt.getTime() + holdDays * 24 * 60 * 60 * 1000);
    const count = await MasterPaymentLedger.countDocuments();
    const royalty = Math.round((booking.price || 0) * 0.15);

    await MasterPaymentLedger.create({
      txnCode: `TXN-2026-${String(count + 1).padStart(4, '0')}`,
      direction: 'credit',
      category: 'service_booking',
      referenceType: 'ServiceBookings',
      referenceId: booking._id,
      referenceCode: booking.bookingCode,
      userId: booking.customerId,
      userRole: 'customer',
      franchiseId: booking.franchiseId,
      grossAmount: booking.price || 0,
      royaltyAmount: royalty,
      netAmount: (booking.price || 0) - royalty,
      gatewayOrBankRef: `PAY_${booking.bookingCode}`,
      settlementStatus: 'holding_window',
      deliveredAt,
      eligibleDispatchAt,
      notes: `In T+${holdDays} day holding window before franchise dispatch`,
    });

    return ok(res, 'Vehicle handed over & queued in 2-3 day holding window', booking);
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
    const body = req.body || {};
    const count = await SupervisorReport.countDocuments();
    const report = await SupervisorReport.create({
      bookingId: body.bookingId || undefined,
      franchiseId: body.franchiseId || undefined,
      category: String(body.category || 'delay').trim().slice(0, 60),
      severity: ['low', 'medium', 'high', 'critical'].includes(body.severity) ? body.severity : 'medium',
      summary: String(body.summary || body.title || '').trim().slice(0, 200),
      details: String(body.details || body.description || '').trim().slice(0, 2000),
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

// Service Supervisor: Delay Reason & Customer Query Update
router.patch('/bookings/:id/delay-update', authorizeRoles('service_sup'), async (req, res) => {
  try {
    const { delayReasonCode, delayRemarks, revisedEta, supervisorReply, resolveQuery } = req.body;
    const booking = await ServiceBooking.findById(req.params.id);
    if (!booking) return fail(res, 'Booking not found', 404);

    if (delayReasonCode !== undefined) booking.delayReasonCode = delayReasonCode;
    if (delayRemarks !== undefined) booking.delayRemarks = delayRemarks;
    if (revisedEta) booking.revisedEta = new Date(revisedEta);
    if (supervisorReply !== undefined) {
      booking.customerQuery = {
        ...booking.customerQuery,
        hasOpenQuery: resolveQuery ? false : (booking.customerQuery?.hasOpenQuery || false),
        supervisorReply,
        resolvedAt: resolveQuery ? new Date() : booking.customerQuery?.resolvedAt,
      };
    }
    await booking.save();
    return ok(res, 'Delay reason and customer update saved', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Service Supervisor: Revenue Summary
router.get('/service-sup/revenue-summary', authorizeRoles('service_sup', 'admin'), async (req, res) => {
  try {
    const [bookings, payments] = await Promise.all([
      ServiceBooking.find().populate('franchiseId', 'garageName'),
      PaymentAndRoyalty.find(),
    ]);

    const completedRevenue = bookings
      .filter((b) => ['completed', 'delivered'].includes(b.status))
      .reduce((s, b) => s + (b.price || 0), 0);
    const pendingRevenue = bookings
      .filter((b) => !['completed', 'delivered', 'cancelled'].includes(b.status))
      .reduce((s, b) => s + (b.price || 0), 0);
    const totalRoyalty = payments.reduce((s, p) => s + (p.royaltyBreakdown?.companyRoyalty || 0), 0);
    const netFranchisePayable = payments.reduce((s, p) => s + (p.royaltyBreakdown?.franchisePayable || 0), 0);

    return ok(res, 'Service revenue summary fetched', {
      completedRevenue,
      pendingRevenue,
      totalRoyalty,
      netFranchisePayable,
    });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Service Supervisor: Daily Work & Revenue Reports
router.get('/service-sup/daily-reports', authorizeRoles('service_sup', 'admin'), async (req, res) => {
  try {
    const reports = await DailySupervisorReport.find()
      .populate('supervisorId', 'name')
      .sort({ createdAt: -1 });
    return ok(res, 'Daily reports fetched', reports);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/service-sup/daily-reports', authorizeRoles('service_sup'), async (req, res) => {
  try {
    const {
      reportDate,
      shiftSlot,
      hubScope,
      slaHealth,
      metrics,
      bottleneckTags,
      priorityGarage,
      pendingBreakdown,
      highlights,
      adminActionRequired,
      urgentAdminReview,
      nextShiftHandover,
      supervisorNotes,
    } = req.body;
    const count = await DailySupervisorReport.countDocuments();
    const safeHealth = ['on_track', 'attention_needed', 'critical'].includes(slaHealth)
      ? slaHealth
      : 'on_track';
    const combinedNotes =
      supervisorNotes ||
      [highlights, adminActionRequired].filter(Boolean).join(' | ');
    const report = await DailySupervisorReport.create({
      reportCode: `DSR-2026-${String(count + 1).padStart(3, '0')}`,
      reportDate: reportDate || new Date().toISOString().slice(0, 10),
      shiftSlot: shiftSlot || 'Full Day (09:00–19:00)',
      hubScope: hubScope || 'All Assigned Hubs',
      slaHealth: safeHealth,
      supervisorId: req.user._id,
      metrics: metrics || {},
      bottleneckTags: Array.isArray(bottleneckTags) ? bottleneckTags.slice(0, 10) : [],
      priorityGarage: priorityGarage || '',
      pendingBreakdown: pendingBreakdown || [],
      highlights: highlights || '',
      adminActionRequired: adminActionRequired || '',
      urgentAdminReview: Boolean(urgentAdminReview),
      nextShiftHandover: nextShiftHandover || '',
      supervisorNotes: combinedNotes,
      status: 'submitted',
    });
    return ok(res, 'Daily work & revenue report submitted to Main Admin', report, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Customer: Cancel booking with reason
router.patch('/bookings/:id/cancel', authorizeRoles('customer'), async (req, res) => {
  try {
    const booking = await ServiceBooking.findOne({ _id: req.params.id, customerId: req.user._id });
    if (!booking) return fail(res, 'Booking not found', 404);
    if (['completed', 'delivered', 'cancelled'].includes(booking.status)) {
      return fail(res, 'This booking can no longer be cancelled', 400);
    }
    const reason = String(req.body?.reason || req.body?.cancellationReason || '').trim();
    booking.status = 'cancelled';
    booking.cancellationReason = reason || 'Cancelled by customer';
    booking.cancelledBy = 'Customer';
    booking.cancelledAt = new Date();
    await booking.save();
    return ok(res, 'Booking cancelled', booking);
  } catch (err) {
    return fail(res, err.message || 'Failed to cancel booking', 500);
  }
});

export default router;
