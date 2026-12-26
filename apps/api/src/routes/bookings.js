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
import { User } from '../models/User.js';
import { ReferralRewardLedger } from '../models/ReferralRewardLedger.js';
import { ok, fail, verifyJWT, authorizeRoles } from '../middleware/auth.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import { notify } from '../services/notificationService.js';
import { sanitizeCompletionLocation, sanitizeCompletionPhotos, sanitizeCompletionPhoto } from '../utils/completionUpload.js';

const router = express.Router();

const DEFAULT_TIME_SLOTS = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '01:00 PM - 03:00 PM',
  '03:00 PM - 05:00 PM',
  '05:00 PM - 07:00 PM',
];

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
    const franchises = await Franchise.find({
      kycStatus: { $in: ['verified', 'approved', 'Verified', 'Approved'] },
    })
      .sort({ createdAt: -1 })
      .lean();

    const mapped = franchises.map((f) => {
      const pickupDrop = Array.isArray(f.supportedModes)
        ? f.supportedModes.includes('doorstep')
        : f.pickupDropAvailable ?? true;
      const hours =
        f.operatingHours ||
        (f.openTime && f.closeTime ? `${f.openTime} - ${f.closeTime}` : '08:30 AM - 08:00 PM');
      return {
        id: String(f._id),
        _id: f._id,
        name: f.garageName || f.workshopName || f.hubName || f.centerName || 'CCCP Service Hub',
        address: f.address || '',
        city: f.city || '',
        district: f.district || '',
        state: f.state || '',
        pincode: f.pincode || f.pinCode || '',
        phone: f.phone || f.contactNumber || '+91 80 4123 9000',
        hours,
        operatingHours: hours,
        rating: f.rating || 4.8,
        pickupDrop,
        pickupDropAvailable: pickupDrop,
        services: f.authorizedServices || f.services || f.specialties || [],
        isOpen: true,
        distanceKm: pincode && (f.pincode === pincode || f.pinCode === pincode) ? 1.5 : null,
      };
    });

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

// Public: Real slot availability for a franchise and date
router.get('/public/available-slots', async (req, res) => {
  try {
    const franchiseId = String(req.query.franchiseId || '').trim();
    const date = String(req.query.date || '').trim();
    if (!franchiseId || !date) {
      return fail(res, 'franchiseId and date are required', 400);
    }
    const occupied = await ServiceBooking.find({
      franchiseId,
      scheduledDate: date,
      status: { $nin: ['cancelled', 'awaiting_payment'] },
    })
      .select('timeSlot')
      .lean();
    const bookedSet = new Set(occupied.map((b) => String(b.timeSlot || '').trim()).filter(Boolean));
    const slots = DEFAULT_TIME_SLOTS.map((slot) => ({
      slot,
      available: !bookedSet.has(slot),
    }));
    return ok(res, 'Available slots fetched', {
      franchiseId,
      date,
      bookedSlots: Array.from(bookedSet),
      availableSlots: slots.filter((s) => s.available).map((s) => s.slot),
      slots,
    });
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
    emitRealtimeEvent({ event: 'vehicle:updated', data: { action: 'created', vehicle }, userIds: [req.user._id] });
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
    emitRealtimeEvent({ event: 'vehicle:updated', data: { action: 'updated', vehicle: updated }, userIds: [req.user._id] });
    return ok(res, 'Vehicle updated', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.delete('/vehicles/:id', async (req, res) => {
  try {
    const deleted = await Vehicle.findOneAndDelete({ _id: req.params.id, ownerId: req.user._id });
    if (!deleted) return fail(res, 'Vehicle not found', 404);
    emitRealtimeEvent({ event: 'vehicle:updated', data: { action: 'deleted', vehicleId: String(req.params.id) }, userIds: [req.user._id] });
    return ok(res, 'Vehicle deleted', { id: req.params.id });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.delete('/bookings/:id', authorizeRoles('customer'), async (req, res) => {
  try {
    const existing = await ServiceBooking.findOne({
      _id: req.params.id,
      customerId: req.user._id,
    }).select('status advancePaidFlag paymentStatus balancePaid');
    if (!existing) return fail(res, 'Booking not found', 404);
    const nonDeletableStatuses = new Set(['accepted', 'in_progress', 'qc_pending', 'rework_required', 'completed', 'delivered']);
    if (
      nonDeletableStatuses.has(existing.status) ||
      existing.advancePaidFlag ||
      existing.balancePaid ||
      String(existing.paymentStatus || '').toLowerCase() === 'paid'
    ) {
      return fail(res, 'Active, completed, or paid bookings cannot be deleted. Please cancel or contact support.', 409);
    }
    const deleted = await ServiceBooking.findOneAndDelete({
      _id: req.params.id,
      customerId: req.user._id,
    });
    if (!deleted) return fail(res, 'Booking not found', 404);
    emitRealtimeEvent({
      event: 'booking:updated',
      data: { action: 'deleted', bookingId: String(req.params.id) },
      userIds: [req.user._id],
      franchiseIds: deleted.franchiseId ? [deleted.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    return ok(res, 'Booking deleted', { id: req.params.id });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Bookings
router.get('/bookings', authorizeRoles('customer', 'franchise_owner', 'technician', 'service_sup', 'admin'), async (req, res) => {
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
      filter = { assignedTechId: req.user._id };
    }

    const bookings = await ServiceBooking.find(filter)
      .populate('customerId', 'name phone email')
      .populate('franchiseId', 'garageName franchiseCode pincode address city latitude longitude')
      .populate('assignedTechId', 'name phone email employeeCode')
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
    const { vehicleId, servicePincode, serviceAddress, serviceMode, franchiseId, serviceId, scheduledDate, timeSlot, serviceName, services, serviceImage, paymentMethod, idempotencyKey } = req.body;
    const effectiveIdemKey = String(idempotencyKey || req.headers['idempotency-key'] || '').trim().slice(0, 128);
    if (effectiveIdemKey) {
      const existingBooking = await ServiceBooking.findOne({ idempotencyKey: effectiveIdemKey, customerId: req.user._id });
      if (existingBooking) {
        const existingPayment = await PaymentAndRoyalty.findOne({ bookingId: existingBooking._id });
        const adv = Number(existingBooking.advanceAmount || existingPayment?.amount || 0);
        return ok(res, 'Existing payment order returned', {
          booking: existingBooking,
          orderId: existingPayment?.providerRef || `ORD_${existingBooking.bookingCode}`,
          razorpayOrderId: '',
          razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
          amountPaise: Math.round(adv * 100),
          totalAmount: existingBooking.price,
          advanceAmount: adv,
          remainingBalance: Math.max(0, existingBooking.price - adv),
        });
      }
    }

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
      totalAmount: computedTotal,
      advanceAmount,
      balanceAmount: remainingBalance,
      balanceDue: remainingBalance,
      paymentMethod: paymentMethod || 'UPI',
      paymentStatus: 'UNPAID',
      scheduledDate,
      timeSlot,
      status: 'awaiting_payment',
      idempotencyKey: effectiveIdemKey,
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
    } else if (process.env.NODE_ENV === 'production') {
      return fail(res, 'Payment gateway verification is not configured on the server', 503);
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
    booking.advancePaid = Number(payment.amount || 0);
    booking.advancePaidFlag = true;
    booking.advanceTxnId = String(payment.providerRef || '');
    booking.balanceDue = Math.max(0, Number(booking.price || 0) - Number(payment.amount || 0));
    booking.paymentStatus = 'PARTIAL';
    await booking.save();

    const fr = booking.franchiseId ? await Franchise.findById(booking.franchiseId).lean() : null;
    const advTxnCode = `TXN-2026-${String(booking.bookingCode || booking._id).replace(/^FIC-/i, '')}-ADV`;
    await MasterPaymentLedger.create({
      transactionCode: advTxnCode,
      direction: 'credit',
      category: 'service_booking',
      referenceId: booking._id,
      referenceCode: `${booking.bookingCode || ''} • 25% Advance`,
      counterpartyName: fr?.garageName || 'CCCP Hub',
      franchiseId: booking.franchiseId || null,
      grossAmount: Number(payment.amount || 0),
      royaltyAmount: 0,
      netAmount: Number(payment.amount || 0),
      status: 'collected_in_fic',
    }).catch(() => {});

    emitRealtimeEvent({
      event: 'booking:created',
      data: booking,
      userIds: [booking.customerId],
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'payment:completed',
      data: { bookingId: String(booking._id), bookingCode: booking.bookingCode, paymentStatus: 'PARTIAL', advancePaid: booking.advancePaid, balanceDue: booking.balanceDue, amount: booking.advancePaid, kind: 'advance' },
      userIds: [booking.customerId],
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'payment:updated',
      data: { bookingId: String(booking._id), bookingCode: booking.bookingCode, paymentStatus: 'PARTIAL', advancePaid: booking.advancePaid, balanceDue: booking.balanceDue },
      userIds: [booking.customerId],
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });

    if (fr?.ownerId) {
      notify({
        userId: fr.ownerId,
        franchiseId: booking.franchiseId || null,
        title: `New Confirmed Booking (${booking.bookingCode})`,
        body: `${booking.serviceName || 'Car Service'} on ${booking.scheduledDate || 'scheduled date'}. Advance ₹${booking.advancePaid} verified.`,
        category: 'booking',
        subCategory: 'booking_confirmed_franchise',
        priority: 'high',
        eventKey: 'booking.advance_paid_franchise',
        link: '/franchise-portal/bookings',
        mobileScreen: 'Bookings',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    notify({
      userId: booking.customerId,
      franchiseId: booking.franchiseId || null,
      title: `Advance Paid (${booking.bookingCode})`,
      body: `₹${payment.amount} received (Ref: ${payment.providerRef}). Your booking is confirmed.`,
      category: 'payment',
      subCategory: 'advance_paid',
      priority: 'high',
      eventKey: 'booking.advance_paid_customer',
      link: '/account/bookings',
      mobileScreen: 'BookingDetail',
      entityType: 'booking',
      entityId: booking._id,
    }).catch(() => {});
    notify({
      targetRole: 'service_sup',
      franchiseId: booking.franchiseId || null,
      title: `Booking Confirmed (${booking.bookingCode})`,
      body: `${booking.serviceName || 'Car Service'} confirmed with advance ₹${booking.advancePaid}.`,
      category: 'booking',
      subCategory: 'booking_confirmed_ops',
      priority: 'normal',
      eventKey: 'booking.advance_paid_ops',
      link: '/admin-portal/bookings',
      mobileScreen: 'Bookings',
      entityType: 'booking',
      entityId: booking._id,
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
    } else if (process.env.NODE_ENV === 'production') {
      return fail(res, 'Payment gateway verification is not configured on the server', 503);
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

    booking.advancePaid = Number(booking.price || booking.totalAmount || 0);
    booking.balanceDue = 0;
    booking.balancePaid = true;
    booking.balanceTxnId = String(razorpay_payment_id || transactionId || '');
    booking.paymentStatus = 'PAID';
    await booking.save();

    const fr = booking.franchiseId ? await Franchise.findById(booking.franchiseId).lean() : null;
    const balTxnCode = `TXN-2026-${String(booking.bookingCode || booking._id).replace(/^FIC-/i, '')}-BAL`;
    const royaltyAmt = Math.round((remaining * 15) / 100);
    await MasterPaymentLedger.create({
      transactionCode: balTxnCode,
      direction: 'credit',
      category: 'service_booking',
      referenceId: booking._id,
      referenceCode: `${booking.bookingCode || ''} • 75% Balance`,
      counterpartyName: fr?.garageName || 'CCCP Hub',
      franchiseId: booking.franchiseId || null,
      grossAmount: remaining,
      royaltyAmount: royaltyAmt,
      netAmount: Math.max(0, remaining - royaltyAmt),
      status: 'holding_window',
    }).catch(() => {});

    emitRealtimeEvent({
      event: 'payment:updated',
      data: { bookingId: String(booking._id), bookingCode: booking.bookingCode, paymentStatus: 'PAID', balanceDue: 0 },
      userIds: [booking.customerId],
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [booking.customerId],
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    notify({
      userId: booking.customerId,
      franchiseId: booking.franchiseId || null,
      title: `Final Payment Received (${booking.bookingCode})`,
      body: `Balance payment of ₹${remaining.toLocaleString('en-IN')} verified. Thank you for choosing FIC CCCP.`,
      category: 'payment',
      subCategory: 'balance_paid',
      priority: 'high',
      eventKey: 'booking.balance_paid_customer',
      link: '/account/bookings',
      mobileScreen: 'BookingDetail',
      entityType: 'booking',
      entityId: booking._id,
    }).catch(() => {});
    if (fr?.ownerId) {
      notify({
        userId: fr.ownerId,
        franchiseId: booking.franchiseId || null,
        title: `Balance Paid (${booking.bookingCode})`,
        body: `Customer settled remaining ₹${remaining.toLocaleString('en-IN')}. Ready for vehicle handover.`,
        category: 'payment',
        subCategory: 'balance_paid_franchise',
        priority: 'high',
        eventKey: 'booking.balance_paid_franchise',
        link: '/franchise-portal/bookings',
        mobileScreen: 'Bookings',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }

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

router.patch('/bookings/:id/franchise-accept', authorizeRoles('franchise_owner', 'admin'), async (req, res) => {
  try {
    let fId = req.user.franchiseId;
    if (!fId && req.user.role === 'franchise_owner') {
      const owned = await Franchise.findOne({ ownerId: req.user._id }).select('_id').lean();
      fId = owned?._id || null;
    }
    const filter = req.user.role === 'franchise_owner'
      ? (fId ? { _id: req.params.id, franchiseId: fId } : { _id: null })
      : { _id: req.params.id };
    const existing = await ServiceBooking.findOne(filter);
    if (!existing) return fail(res, 'Booking not found for your franchise', 404);
    if (['cancelled', 'completed', 'delivered'].includes(existing.status)) {
      return fail(res, `Cannot accept a ${existing.status} booking`, 409);
    }
    if (existing.status === 'confirmed') {
      return ok(res, 'Booking already confirmed', existing);
    }

    existing.status = 'confirmed';
    existing.acceptedAt = new Date();
    await existing.save();

    const booking = await ServiceBooking.findById(existing._id)
      .populate('customerId', 'name phone email')
      .populate('franchiseId', 'garageName franchiseCode pincode address city latitude longitude')
      .populate('assignedTechId', 'name phone email employeeCode');

    const custId = booking.customerId?._id || booking.customerId;
    if (custId) {
      notify({
        userId: custId,
        franchiseId: booking.franchiseId?._id || null,
        title: `Booking Confirmed (${booking.bookingCode})`,
        body: `${booking.franchiseId?.garageName || 'Your service center'} accepted your ${booking.serviceName || 'car service'} booking.`,
        category: 'booking',
        subCategory: 'franchise_accepted',
        priority: 'high',
        eventKey: 'booking.franchise_accepted',
        link: '/account/bookings',
        mobileScreen: 'BookingDetail',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    const frIds = booking.franchiseId?._id ? [booking.franchiseId._id] : [];
    emitRealtimeEvent({
      event: 'booking:accepted',
      data: booking,
      userIds: [custId, req.user._id].filter(Boolean),
      franchiseIds: frIds,
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [custId, req.user._id].filter(Boolean),
      franchiseIds: frIds,
      roles: ['admin', 'service_sup'],
    });
    return ok(res, 'Booking accepted by franchise', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/reject', authorizeRoles('franchise_owner', 'admin'), async (req, res) => {
  try {
    const reason = String(req.body?.reason || req.body?.rejectReason || '').trim();
    if (reason.length < 3) return fail(res, 'Rejection reason is required (min 3 characters)', 400);

    let fId = req.user.franchiseId;
    if (!fId && req.user.role === 'franchise_owner') {
      const owned = await Franchise.findOne({ ownerId: req.user._id }).select('_id').lean();
      fId = owned?._id || null;
    }
    const filter = req.user.role === 'franchise_owner'
      ? (fId ? { _id: req.params.id, franchiseId: fId } : { _id: null })
      : { _id: req.params.id };
    const existing = await ServiceBooking.findOne(filter);
    if (!existing) return fail(res, 'Booking not found for your franchise', 404);
    if (['completed', 'delivered', 'cancelled'].includes(existing.status)) {
      return fail(res, `Cannot reject a ${existing.status} booking`, 409);
    }

    existing.status = 'cancelled';
    existing.cancelledBy = req.user.role;
    existing.cancellationReason = reason;
    existing.cancelledAt = new Date();
    await existing.save();

    const booking = await ServiceBooking.findById(existing._id)
      .populate('customerId', 'name phone email')
      .populate('franchiseId', 'garageName franchiseCode pincode address city latitude longitude')
      .populate('assignedTechId', 'name phone email employeeCode');

    const custId = booking.customerId?._id || booking.customerId;
    if (custId) {
      notify({
        userId: custId,
        franchiseId: booking.franchiseId?._id || null,
        title: `Booking Declined (${booking.bookingCode})`,
        body: `${booking.franchiseId?.garageName || 'Service center'} declined your booking. Reason: ${reason}`,
        category: 'booking',
        subCategory: 'franchise_declined',
        priority: 'urgent',
        isCritical: true,
        eventKey: 'booking.franchise_rejected',
        link: '/account/bookings',
        mobileScreen: 'BookingDetail',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    const frIds = booking.franchiseId?._id ? [booking.franchiseId._id] : [];
    emitRealtimeEvent({
      event: 'booking:rejected',
      data: { booking, reason },
      userIds: [custId, req.user._id].filter(Boolean),
      franchiseIds: frIds,
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [custId, req.user._id].filter(Boolean),
      franchiseIds: frIds,
      roles: ['admin', 'service_sup'],
    });
    return ok(res, 'Booking rejected', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/assign', authorizeRoles('franchise_owner', 'admin'), async (req, res) => {
  try {
    const { technicianId } = req.body || {};
    if (!technicianId) return fail(res, 'technicianId is required', 400);

    const existing = await ServiceBooking.findOne(
      req.user.role === 'franchise_owner'
        ? { _id: req.params.id, franchiseId: req.user.franchiseId }
        : { _id: req.params.id }
    );
    if (!existing) return fail(res, 'Booking not found for your franchise', 404);
    if (['completed', 'delivered', 'cancelled'].includes(existing.status)) {
      return fail(res, 'Cannot reassign a completed, delivered, or cancelled booking', 409);
    }

    const tech = await User.findById(technicianId).select('name phone email role franchiseId isActive accountStatus');
    if (!tech || tech.role !== 'technician') return fail(res, 'Selected technician account not found', 404);
    if (!tech.isActive || tech.accountStatus === 'suspended' || tech.accountStatus === 'dismissed') {
      return fail(res, 'Cannot assign job to an inactive or suspended technician', 400);
    }
    if (
      req.user.role === 'franchise_owner' &&
      (!tech.franchiseId || !existing.franchiseId || String(tech.franchiseId) !== String(existing.franchiseId))
    ) {
      return fail(res, 'Technician belongs to a different franchise', 403);
    }

    const previousTechId = existing.assignedTechId ? String(existing.assignedTechId) : null;
    const isReassignment = Boolean(previousTechId && previousTechId !== String(tech._id));

    existing.assignedTechId = tech._id;
    existing.status = 'assigned';
    existing.acceptedAt = null;
    await existing.save();

    const booking = await ServiceBooking.findById(existing._id)
      .populate('customerId', 'name phone email')
      .populate('franchiseId', 'garageName franchiseCode pincode address city latitude longitude')
      .populate('assignedTechId', 'name phone email employeeCode');

    const frIdForNotif = booking.franchiseId?._id || existing.franchiseId || null;
    notify({
      userId: tech._id,
      franchiseId: frIdForNotif,
      title: `${isReassignment ? 'Reassigned Job' : 'New Job Assigned'} (${booking.bookingCode})`,
      body: `${booking.serviceName || 'Car Service'} scheduled for ${booking.scheduledDate || 'today'}.`,
      category: 'service',
      subCategory: isReassignment ? 'job_reassigned' : 'job_assigned',
      priority: 'urgent',
      eventKey: isReassignment ? 'booking.tech_reassigned' : 'booking.tech_assigned',
      link: '/technician-portal/jobs',
      mobileScreen: 'Jobs',
      entityType: 'booking',
      entityId: booking._id,
    }).catch(() => {});
    if (booking.customerId?._id || booking.customerId) {
      notify({
        userId: booking.customerId._id || booking.customerId,
        franchiseId: frIdForNotif,
        title: `Technician Assigned (${booking.bookingCode})`,
        body: `${tech.name} has been assigned to your ${booking.serviceName || 'service'} booking.`,
        category: 'booking',
        subCategory: 'technician_assigned',
        priority: 'high',
        eventKey: 'booking.customer_tech_assigned',
        link: '/account/bookings',
        mobileScreen: 'BookingDetail',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    if (isReassignment && previousTechId) {
      notify({
        userId: previousTechId,
        franchiseId: frIdForNotif,
        title: `Job Reassigned (${booking.bookingCode})`,
        body: `Booking ${booking.bookingCode} has been reassigned to another technician.`,
        category: 'service',
        subCategory: 'job_unassigned',
        priority: 'high',
        eventKey: 'booking.tech_unassigned',
        link: '/technician-portal/jobs',
        mobileScreen: 'Jobs',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }

    const baseRecipients = [
      booking.customerId?._id || booking.customerId,
      tech._id,
      ...(isReassignment ? [previousTechId] : []),
    ].filter(Boolean);

    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: baseRecipients,
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: isReassignment ? 'job:reassigned' : 'job:assigned',
      data: {
        booking,
        bookingId: String(booking._id),
        previousTechId,
        newTechId: String(tech._id),
      },
      userIds: baseRecipients,
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin', 'service_sup'],
    });

    return ok(res, isReassignment ? 'Technician reassigned' : 'Technician assigned', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/accept', authorizeRoles('technician'), async (req, res) => {
  try {
    const existing = await ServiceBooking.findById(req.params.id);
    if (!existing) return fail(res, 'Booking not found', 404);
    if (!existing.assignedTechId || String(existing.assignedTechId) !== String(req.user._id)) {
      return fail(res, 'Forbidden: Booking is not assigned to you', 403);
    }
    if (['cancelled', 'completed', 'delivered'].includes(existing.status)) {
      return fail(res, `Cannot accept a ${existing.status} booking`, 409);
    }
    if (existing.status === 'accepted' || existing.status === 'in_progress') {
      const populatedExisting = await ServiceBooking.findById(existing._id)
        .populate('customerId', 'name phone email')
        .populate('franchiseId', 'garageName franchiseCode pincode address city latitude longitude')
        .populate('assignedTechId', 'name phone email employeeCode');
      return ok(res, 'Job already accepted', populatedExisting);
    }

    existing.status = 'accepted';
    existing.acceptedAt = new Date();
    await existing.save();

    const booking = await ServiceBooking.findById(existing._id)
      .populate('customerId', 'name phone email')
      .populate('franchiseId', 'garageName franchiseCode pincode address city latitude longitude')
      .populate('assignedTechId', 'name phone email employeeCode');

    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [booking.customerId?._id || booking.customerId, req.user._id].filter(Boolean),
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'job:accepted',
      data: booking,
      userIds: [booking.customerId?._id || booking.customerId, req.user._id].filter(Boolean),
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin', 'service_sup'],
    });
    const acceptedCustId = booking.customerId?._id || booking.customerId;
    if (acceptedCustId) {
      notify({
        userId: acceptedCustId,
        franchiseId: booking.franchiseId?._id || null,
        title: `Job Accepted (${booking.bookingCode})`,
        body: `${req.user.name || 'Your technician'} accepted your service booking.`,
        category: 'booking',
        subCategory: 'tech_accepted',
        priority: 'high',
        eventKey: 'booking.tech_accepted',
        link: '/account/bookings',
        mobileScreen: 'BookingDetail',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }

    return ok(res, 'Job accepted', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/start', authorizeRoles('technician'), async (req, res) => {
  try {
    const existing = await ServiceBooking.findById(req.params.id);
    if (!existing) return fail(res, 'Booking not found', 404);
    if (!existing.assignedTechId || String(existing.assignedTechId) !== String(req.user._id)) {
      return fail(res, 'Forbidden: Booking is not assigned to you', 403);
    }
    if (['cancelled', 'completed', 'delivered'].includes(existing.status)) {
      return fail(res, `Cannot start a ${existing.status} booking`, 409);
    }

    const { beforePhotoUrl } = req.body || {};
    const safeBefore = beforePhotoUrl ? sanitizeCompletionPhoto(beforePhotoUrl) : '';
    if (safeBefore) existing.beforePhotoUrl = safeBefore;
    if (!existing.acceptedAt) existing.acceptedAt = new Date();
    existing.status = 'in_progress';
    if (!existing.startedAt) existing.startedAt = new Date();
    await existing.save();

    const booking = await ServiceBooking.findById(existing._id)
      .populate('customerId', 'name phone email')
      .populate('franchiseId', 'garageName franchiseCode pincode address city latitude longitude')
      .populate('assignedTechId', 'name phone email employeeCode');

    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [booking.customerId?._id || booking.customerId, req.user._id].filter(Boolean),
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'job:started',
      data: booking,
      userIds: [booking.customerId?._id || booking.customerId, req.user._id].filter(Boolean),
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin', 'service_sup'],
    });
    const startedCustId = booking.customerId?._id || booking.customerId;
    if (startedCustId) {
      notify({
        userId: startedCustId,
        franchiseId: booking.franchiseId?._id || null,
        title: `Service In Progress (${booking.bookingCode})`,
        body: `${req.user.name || 'Technician'} has started work on your ${booking.serviceName || 'vehicle service'}.`,
        category: 'service',
        subCategory: 'job_started',
        priority: 'high',
        eventKey: 'booking.started',
        link: '/account/bookings',
        mobileScreen: 'BookingDetail',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    return ok(res, 'Job started', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/complete', authorizeRoles('technician'), async (req, res) => {
  try {
    const existing = await ServiceBooking.findById(req.params.id);
    if (!existing) return fail(res, 'Booking not found', 404);
    if (!existing.assignedTechId || String(existing.assignedTechId) !== String(req.user._id)) {
      return fail(res, 'Forbidden: Booking is not assigned to you', 403);
    }
    if (existing.status === 'cancelled') {
      return fail(res, 'Cannot complete a cancelled booking', 409);
    }
    if (['completed', 'delivered'].includes(existing.status) && existing.completedAt) {
      return fail(res, 'This job has already been marked as completed', 409);
    }

    const body = req.body || {};
    const photos = sanitizeCompletionPhotos(body.completionPhotos || body.photos || body.afterPhotos || body.afterPhotoUrl || body.photoUrl);
    const location = sanitizeCompletionLocation(body.completionLocation || body.location || { latitude: body.latitude, longitude: body.longitude, address: body.address });
    const completionNotes = String(body.completionNotes || body.qcNotes || body.notes || '').trim().slice(0, 600);

    if (photos.length > 0) {
      existing.completionPhotos = photos;
      existing.afterPhotoUrl = photos[0];
    }
    if (location.latitude !== null && location.longitude !== null) {
      existing.completionLocation = location;
    }
    if (completionNotes) {
      existing.completionNotes = completionNotes;
      existing.serviceSupRemarks = existing.serviceSupRemarks || completionNotes;
    }
    if (body.qcChecklist && typeof body.qcChecklist === 'object' && !Array.isArray(body.qcChecklist)) {
      existing.qcChecklist = {
        exteriorWash: Boolean(body.qcChecklist.exteriorWash),
        interiorVac: Boolean(body.qcChecklist.interiorVac),
        glassMirrors: Boolean(body.qcChecklist.glassMirrors),
        tyresWheels: Boolean(body.qcChecklist.tyresWheels),
        zeroScratches: Boolean(body.qcChecklist.zeroScratches),
      };
    }

    existing.status = 'completed';
    existing.completedAt = new Date();
    if (!existing.startedAt) existing.startedAt = existing.completedAt;
    if (!existing.acceptedAt) existing.acceptedAt = existing.completedAt;

    if (!existing.techPayoutAmount || existing.techPayoutAmount <= 0) {
      const baseTotal = Number(existing.totalAmount || existing.price || 0);
      existing.techPayoutAmount = Math.max(0, Math.round(baseTotal * 0.25));
      existing.techPayoutStatus = existing.techPayoutStatus || 'pending';
    }
    await existing.save();

    const booking = await ServiceBooking.findById(existing._id)
      .populate('customerId', 'name phone email')
      .populate('franchiseId', 'garageName franchiseCode pincode address city latitude longitude')
      .populate('assignedTechId', 'name phone email employeeCode');

    const doneCustId = booking.customerId?._id || booking.customerId;
    if (doneCustId) {
      notify({
        userId: doneCustId,
        franchiseId: booking.franchiseId?._id || null,
        title: `Service Completed (${booking.bookingCode})`,
        body: `${req.user.name || 'Technician'} has completed your vehicle service. Final QC review is underway.`,
        category: 'service',
        subCategory: 'job_completed',
        priority: 'high',
        eventKey: 'booking.completed',
        link: '/account/bookings',
        mobileScreen: 'BookingDetail',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    notify({
      targetRole: 'service_sup',
      franchiseId: booking.franchiseId?._id || null,
      title: `QC Review Needed (${booking.bookingCode})`,
      body: `${req.user.name || 'Technician'} completed ${booking.serviceName || 'service'} (${booking.bookingCode}).`,
      category: 'approval',
      subCategory: 'qc_pending',
      priority: 'high',
      eventKey: 'booking.qc_pending',
      link: '/admin-portal/bookings',
      mobileScreen: 'QCQueue',
      entityType: 'booking',
      entityId: booking._id,
    }).catch(() => {});

    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [booking.customerId?._id || booking.customerId, req.user._id].filter(Boolean),
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'job:completed',
      data: booking,
      userIds: [booking.customerId?._id || booking.customerId, req.user._id].filter(Boolean),
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'payout:updated',
      data: {
        bookingId: String(booking._id),
        bookingCode: booking.bookingCode,
        techPayoutAmount: booking.techPayoutAmount,
        techPayoutStatus: booking.techPayoutStatus,
      },
      userIds: [req.user._id],
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin'],
    });

    return ok(res, 'Job completed and synced', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/bookings/:id/estimates', authorizeRoles('technician'), async (req, res) => {
  try {
    const booking = await ServiceBooking.findOne({ _id: req.params.id, assignedTechId: req.user._id }).select('_id customerId franchiseId');
    if (!booking) return fail(res, 'Booking not assigned to you', 403);
    const { lineItems, items, description, amount, reason } = req.body || {};
    let safeItems = [];
    if (Array.isArray(lineItems) && lineItems.length > 0) {
      safeItems = lineItems.map((i) => ({ label: String(i.label || i.name || '').trim().slice(0, 120), amount: Math.max(0, Number(i.amount ?? i.price ?? 0)) }));
    } else if (Array.isArray(items) && items.length > 0) {
      safeItems = items.map((i) => ({ label: String(i.name || i.label || '').trim().slice(0, 120), amount: Math.max(0, Number(i.price ?? i.amount ?? 0) * Math.max(1, Number(i.qty || 1))) }));
    } else if (description && Number(amount) > 0) {
      safeItems = [{ label: `${String(description).trim().slice(0, 100)}${reason ? ` (${String(reason).trim().slice(0, 40)})` : ''}`, amount: Math.max(0, Number(amount)) }];
    }
    if (safeItems.length === 0) return fail(res, 'At least one extra-work item is required', 400);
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
    emitRealtimeEvent({
      event: 'estimate:created',
      data: estimate,
      userIds: [booking.customerId].filter(Boolean),
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    if (booking.customerId) {
      notify({
        userId: booking.customerId,
        franchiseId: booking.franchiseId || null,
        title: 'Extra Work Estimate Awaiting Approval',
        body: `Your technician submitted an additional estimate of ₹${totalAmount.toLocaleString('en-IN')}. Tap to approve or decline.`,
        category: 'approval',
        subCategory: 'estimate_pending',
        priority: 'urgent',
        eventKey: 'estimate.created',
        link: '/account/bookings',
        mobileScreen: 'BookingDetail',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    return ok(res, 'Extra work estimate submitted to customer', estimate, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/estimates/:estId/decision', authorizeRoles('customer'), async (req, res) => {
  try {
    const customerDecision = String(req.body?.customerDecision || req.body?.decision || '').trim().toLowerCase();
    if (!['approved', 'rejected'].includes(customerDecision)) {
      return fail(res, 'Decision must be approved or rejected', 400);
    }
    const booking = await ServiceBooking.findOne({ _id: req.params.id, customerId: req.user._id }).select('_id franchiseId assignedTechId');
    if (!booking) return fail(res, 'Booking not found', 404);
    const estimate = await Estimate.findOneAndUpdate(
      { _id: req.params.estId, bookingId: booking._id },
      { customerDecision, decidedAt: new Date() },
      { new: true }
    );
    if (!estimate) return fail(res, 'Estimate not found', 404);
    emitRealtimeEvent({
      event: 'estimate:updated',
      data: estimate,
      userIds: [req.user._id, booking.assignedTechId].filter(Boolean),
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    if (booking.assignedTechId) {
      notify({
        userId: booking.assignedTechId,
        franchiseId: booking.franchiseId || null,
        title: `Estimate ${customerDecision === 'approved' ? 'Approved' : 'Declined'}`,
        body: `Customer ${customerDecision} your extra work estimate of ₹${Number(estimate.totalAmount || 0).toLocaleString('en-IN')}.`,
        category: 'approval',
        subCategory: `estimate_${customerDecision}`,
        priority: 'high',
        eventKey: `estimate.${customerDecision}`,
        link: '/technician-portal/jobs',
        mobileScreen: 'Jobs',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    return ok(res, `Estimate ${customerDecision}`, estimate);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/submit-qc', authorizeRoles('technician'), async (req, res) => {
  try {
    const existing = await ServiceBooking.findById(req.params.id);
    if (!existing) return fail(res, 'Booking not found', 404);
    if (!existing.assignedTechId || String(existing.assignedTechId) !== String(req.user._id)) {
      return fail(res, 'Forbidden: Booking is not assigned to you', 403);
    }
    if (existing.status === 'cancelled') {
      return fail(res, 'Cannot submit QC for a cancelled booking', 409);
    }

    const body = req.body || {};
    const photos = sanitizeCompletionPhotos(body.completionPhotos || body.photos || body.afterPhotos || body.afterPhotoUrl);
    if (photos.length > 0) {
      existing.completionPhotos = photos;
      existing.afterPhotoUrl = photos[0];
    }
    const loc = sanitizeCompletionLocation(body.completionLocation || body.location);
    if (loc.latitude !== null && loc.longitude !== null) {
      existing.completionLocation = loc;
    }
    if (body.qcChecklist && typeof body.qcChecklist === 'object' && !Array.isArray(body.qcChecklist)) {
      existing.qcChecklist = {
        exteriorWash: Boolean(body.qcChecklist.exteriorWash),
        interiorVac: Boolean(body.qcChecklist.interiorVac),
        glassMirrors: Boolean(body.qcChecklist.glassMirrors),
        tyresWheels: Boolean(body.qcChecklist.tyresWheels),
        zeroScratches: Boolean(body.qcChecklist.zeroScratches),
      };
    }
    if (body.qcNotes || body.notes) {
      existing.completionNotes = String(body.qcNotes || body.notes).trim().slice(0, 600);
    }
    existing.status = 'completed';
    if (!existing.completedAt) existing.completedAt = new Date();
    if (!existing.techPayoutAmount || existing.techPayoutAmount <= 0) {
      existing.techPayoutAmount = Math.max(0, Math.round(Number(existing.totalAmount || existing.price || 0) * 0.25));
      existing.techPayoutStatus = existing.techPayoutStatus || 'pending';
    }
    await existing.save();

    const booking = await ServiceBooking.findById(existing._id)
      .populate('customerId', 'name phone email')
      .populate('franchiseId', 'garageName franchiseCode pincode address city latitude longitude')
      .populate('assignedTechId', 'name phone email employeeCode');

    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [booking.customerId?._id || booking.customerId, req.user._id].filter(Boolean),
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'job:completed',
      data: booking,
      userIds: [booking.customerId?._id || booking.customerId, req.user._id].filter(Boolean),
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'payout:updated',
      data: {
        bookingId: String(booking._id),
        bookingCode: booking.bookingCode,
        techPayoutAmount: booking.techPayoutAmount,
        techPayoutStatus: booking.techPayoutStatus,
      },
      userIds: [req.user._id],
      franchiseIds: booking.franchiseId?._id ? [booking.franchiseId._id] : [],
      roles: ['admin'],
    });
    notify({
      targetRole: 'service_sup',
      franchiseId: booking.franchiseId?._id || null,
      title: `QC Submitted (${booking.bookingCode})`,
      body: `${req.user.name || 'Technician'} submitted completion evidence for QC review.`,
      category: 'approval',
      subCategory: 'qc_pending',
      priority: 'high',
      eventKey: 'booking.qc_submitted',
      link: '/admin-portal/bookings',
      mobileScreen: 'QCQueue',
      entityType: 'booking',
      entityId: booking._id,
    }).catch(() => {});
    return ok(res, 'Submitted for Service Supervisor QC', booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/bookings/:id/payout-status', authorizeRoles('franchise_owner', 'admin'), async (req, res) => {
  try {
    const status = String(req.body?.status || '').trim().toLowerCase();
    if (!['pending', 'approved', 'paid'].includes(status)) {
      return fail(res, 'Invalid payout status', 400);
    }
    const query = req.user.role === 'franchise_owner'
      ? { _id: req.params.id, franchiseId: req.user.franchiseId }
      : { _id: req.params.id };
    const booking = await ServiceBooking.findOne(query);
    if (!booking) return fail(res, 'Booking not found', 404);
    if (!booking.assignedTechId) return fail(res, 'No technician assigned to this booking', 400);
    if (booking.techPayoutStatus === 'paid' && status === 'paid') {
      return ok(res, 'Payout already marked as paid', booking);
    }
    if (!booking.techPayoutAmount || booking.techPayoutAmount <= 0) {
      booking.techPayoutAmount = Math.max(0, Math.round(Number(booking.totalAmount || booking.price || 0) * 0.25));
    }
    booking.techPayoutStatus = status;
    if (status === 'paid') {
      booking.techPayoutPaidAt = new Date();
      booking.techPayoutTxnId = String(req.body?.txnId || `TECHPAY-${Date.now()}`).slice(0, 80);
    }
    await booking.save();
    emitRealtimeEvent({
      event: 'payout:updated',
      data: {
        bookingId: String(booking._id),
        bookingCode: booking.bookingCode,
        techPayoutAmount: booking.techPayoutAmount,
        techPayoutStatus: booking.techPayoutStatus,
        techPayoutPaidAt: booking.techPayoutPaidAt,
        techPayoutTxnId: booking.techPayoutTxnId,
      },
      userIds: [booking.assignedTechId].filter(Boolean),
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin'],
    });
    if (status === 'paid') {
      notify({
        userId: booking.assignedTechId,
        franchiseId: booking.franchiseId || null,
        title: `Payout Credited (${booking.bookingCode})`,
        body: `₹${booking.techPayoutAmount.toLocaleString('en-IN')} has been paid for job ${booking.bookingCode}.`,
        category: 'payout',
        subCategory: 'tech_payout_paid',
        priority: 'high',
        eventKey: 'payout.paid',
        link: '/technician-portal/earnings',
        mobileScreen: 'Earnings',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    return ok(res, `Technician payout marked as ${status}`, booking);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/technician/earnings', authorizeRoles('technician'), async (req, res) => {
  try {
    const completedBookings = await ServiceBooking.find({
      assignedTechId: req.user._id,
      status: { $in: ['completed', 'delivered'] },
    })
      .select('bookingCode serviceName totalAmount price techPayoutAmount techPayoutStatus techPayoutPaidAt techPayoutTxnId completedAt deliveredAt scheduledDate status')
      .sort({ completedAt: -1, createdAt: -1 });

    const jobEarnings = completedBookings.map((b) => {
      const amount = b.techPayoutAmount > 0 ? b.techPayoutAmount : Math.round(Number(b.totalAmount || b.price || 0) * 0.25);
      return {
        _id: `job-earn-${b._id}`,
        bookingId: String(b._id),
        jobId: b.bookingCode,
        service: b.serviceName || 'Car Service',
        serviceAmount: Number(b.totalAmount || b.price || 0),
        amount,
        status: b.techPayoutStatus === 'paid' ? 'Paid' : b.techPayoutStatus === 'approved' ? 'Approved' : 'Pending',
        payoutStatus: b.techPayoutStatus || 'pending',
        paidAt: b.techPayoutPaidAt || null,
        txnId: b.techPayoutTxnId || '',
        date: b.completedAt || b.deliveredAt || b.scheduledDate,
        source: 'Workshop Payout',
      };
    });

    const referrals = await ReferralRewardLedger.find({ technicianId: req.user._id })
      .populate('leadId', 'leadCode vehicleRegNo customerName status')
      .sort({ createdAt: -1 });

    const jobPaid = jobEarnings.filter((e) => e.payoutStatus === 'paid').reduce((s, e) => s + e.amount, 0);
    const jobPending = jobEarnings.filter((e) => e.payoutStatus !== 'paid').reduce((s, e) => s + e.amount, 0);
    const refEarned = referrals.reduce((s, r) => s + Number(r.rewardAmount || 0), 0);
    const refPaid = referrals.filter((r) => r.payoutStatus === 'paid').reduce((s, r) => s + Number(r.rewardAmount || 0), 0);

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
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/technician/availability', authorizeRoles('technician'), async (req, res) => {
  try {
    const isOnDuty = req.body?.isOnDuty !== undefined ? Boolean(req.body.isOnDuty) : Boolean(req.body?.available);
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { isOnDuty },
      { new: true }
    ).select('-passwordHash');
    emitRealtimeEvent({
      event: 'technician:updated',
      data: updated,
      userIds: [req.user._id],
      franchiseIds: updated?.franchiseId ? [updated.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    return ok(res, `Availability updated to ${isOnDuty ? 'Online' : 'Offline'}`, { user: updated, isOnDuty });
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
    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [booking.customerId, booking.assignedTechId].filter(Boolean),
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    if (decision === 'reject') {
      if (booking.assignedTechId) {
        notify({
          userId: booking.assignedTechId,
          franchiseId: booking.franchiseId || null,
          title: `Rework Required (${booking.bookingCode})`,
          body: `QC feedback: ${booking.serviceSupRemarks}`,
          category: 'service',
          subCategory: 'qc_rework',
          priority: 'urgent',
          isCritical: true,
          eventKey: 'booking.qc_rejected',
          link: '/technician-portal/jobs',
          mobileScreen: 'Jobs',
          entityType: 'booking',
          entityId: booking._id,
        }).catch(() => {});
      }
      if (booking.franchiseId) {
        const fr = await Franchise.findById(booking.franchiseId).select('ownerId').lean().catch(() => null);
        if (fr?.ownerId) {
          notify({
            userId: fr.ownerId,
            franchiseId: booking.franchiseId,
            title: `QC Rework Flagged (${booking.bookingCode})`,
            body: `Supervisor requested rework: ${booking.serviceSupRemarks}`,
            category: 'service',
            subCategory: 'qc_rework',
            priority: 'high',
            eventKey: 'booking.qc_rejected_franchise',
            link: '/franchise-portal/bookings',
            mobileScreen: 'Bookings',
            entityType: 'booking',
            entityId: booking._id,
          }).catch(() => {});
        }
      }
    } else if (booking.customerId) {
      notify({
        userId: booking.customerId,
        franchiseId: booking.franchiseId || null,
        title: `Quality Check Passed (${booking.bookingCode})`,
        body: `Your vehicle passed final QC inspection and is ready for handover.`,
        category: 'service',
        subCategory: 'qc_approved',
        priority: 'high',
        eventKey: 'booking.qc_approved',
        link: '/account/bookings',
        mobileScreen: 'BookingDetail',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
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

    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [booking.customerId, booking.assignedTechId].filter(Boolean),
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    if (booking.customerId) {
      notify({
        userId: booking.customerId,
        franchiseId: booking.franchiseId || null,
        title: `Vehicle Delivered (${booking.bookingCode})`,
        body: `Your serviced vehicle has been handed over. Thank you for choosing FIC CCCP.`,
        category: 'booking',
        subCategory: 'delivered',
        priority: 'high',
        eventKey: 'booking.delivered',
        link: '/account/bookings',
        mobileScreen: 'BookingDetail',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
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
    emitRealtimeEvent({
      event: 'report:updated',
      data: { action: 'created', report },
      roles: ['admin', 'service_sup'],
    });
    notify({
      targetRole: 'admin',
      franchiseId: report.franchiseId || null,
      title: `Escalation Reported (${report.reportCode})`,
      body: `${report.severity.toUpperCase()}: ${report.summary || report.category}`,
      category: 'report',
      subCategory: 'escalation_created',
      priority: report.severity === 'critical' ? 'urgent' : 'high',
      isCritical: report.severity === 'critical',
      eventKey: 'report.escalation_created',
      link: '/admin-portal/reports',
      mobileScreen: 'Reports',
      entityType: 'report',
      entityId: report._id,
    }).catch(() => {});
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
    emitRealtimeEvent({
      event: 'report:updated',
      data: { action: 'resolved', report: updated },
      roles: ['admin', 'service_sup'],
    });
    if (updated?.submittedBy) {
      notify({
        userId: updated.submittedBy,
        franchiseId: updated.franchiseId || null,
        title: `Escalation ${updated.status || 'resolved'} (${updated.reportCode || ''})`,
        body: adminDirective || 'Main Admin reviewed your escalation report.',
        category: 'report',
        subCategory: 'escalation_resolved',
        priority: 'normal',
        eventKey: 'report.escalation_resolved',
        link: '/admin-portal/reports',
        mobileScreen: 'Reports',
        entityType: 'report',
        entityId: updated._id,
      }).catch(() => {});
    }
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
    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [booking.customerId, booking.assignedTechId].filter(Boolean),
      franchiseIds: [booking.franchiseId].filter(Boolean),
      roles: ['admin', 'service_sup'],
    });
    if (booking.customerId) {
      notify({
        userId: booking.customerId,
        franchiseId: booking.franchiseId || null,
        title: `Update on Booking ${booking.bookingCode}`,
        body: supervisorReply || delayRemarks || `Delay reason updated: ${delayReasonCode || 'Service update'}.`,
        category: 'booking',
        subCategory: 'delay_update',
        priority: 'high',
        eventKey: 'booking.delay_updated',
        link: '/account/bookings',
        mobileScreen: 'BookingDetail',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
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
    const lastReport = await DailySupervisorReport.findOne({ reportCode: /^DSR-\d{4}-\d+/ })
      .sort({ createdAt: -1 })
      .select('reportCode')
      .lean();
    const year = new Date().getFullYear();
    const lastSeqMatch = String(lastReport?.reportCode || '').match(/(\d+)$/);
    const count = await DailySupervisorReport.countDocuments();
    const nextSeq = Math.max(count + 1, lastSeqMatch ? Number(lastSeqMatch[1]) + 1 : 1);
    let reportCode = `DSR-${year}-${String(nextSeq).padStart(3, '0')}`;
    const existingCode = await DailySupervisorReport.exists({ reportCode });
    if (existingCode) {
      reportCode = `DSR-${year}-${String(Date.now()).slice(-5)}`;
    }
    const safeBreakdown = Array.isArray(pendingBreakdown)
      ? pendingBreakdown.map((item) => ({
          ...(item?.bookingId && mongoose.Types.ObjectId.isValid(item.bookingId) ? { bookingId: item.bookingId } : {}),
          bookingCode: String(item?.bookingCode || '').slice(0, 60),
          delayReasonCode: String(item?.delayReasonCode || 'other').slice(0, 60),
          delayRemarks: String(item?.delayRemarks || '').slice(0, 400),
        }))
      : [];
    const safeHealth = ['on_track', 'attention_needed', 'critical'].includes(slaHealth)
      ? slaHealth
      : 'on_track';
    const combinedNotes =
      supervisorNotes ||
      [highlights, adminActionRequired].filter(Boolean).join(' | ');
    const report = await DailySupervisorReport.create({
      reportCode,
      reportDate: reportDate || new Date().toISOString().slice(0, 10),
      shiftSlot: shiftSlot || 'Full Day (09:00–19:00)',
      hubScope: hubScope || 'All Assigned Hubs',
      slaHealth: safeHealth,
      supervisorId: req.user._id,
      metrics: metrics || {},
      bottleneckTags: Array.isArray(bottleneckTags) ? bottleneckTags.slice(0, 10) : [],
      priorityGarage: priorityGarage || '',
      pendingBreakdown: safeBreakdown,
      highlights: highlights || '',
      adminActionRequired: adminActionRequired || '',
      urgentAdminReview: Boolean(urgentAdminReview),
      nextShiftHandover: nextShiftHandover || '',
      supervisorNotes: combinedNotes,
      status: 'submitted',
    });
    emitRealtimeEvent({
      event: 'report:updated',
      data: { action: 'daily_report_created', report },
      roles: ['admin', 'service_sup'],
    });
    notify({
      targetRole: 'admin',
      title: `Daily Service Report (${report.reportCode})`,
      body: `Health: ${safeHealth.replace(/_/g, ' ')} · ${report.reportDate}${urgentAdminReview ? ' (Urgent review requested)' : ''}.`,
      category: 'report',
      subCategory: 'service_daily_report',
      priority: urgentAdminReview ? 'urgent' : 'normal',
      eventKey: 'report.service_daily_submitted',
      link: '/admin-portal/reports',
      mobileScreen: 'Reports',
      entityType: 'report',
      entityId: report._id,
    }).catch(() => {});
    return ok(res, 'Daily work & revenue report submitted to Main Admin', report, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/service-sup/daily-reports/:id/review', authorizeRoles('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail(res, 'Invalid report ID', 400);
    }
    const adminRemarks = String(req.body?.adminRemarks || '').trim().slice(0, 1000);
    const report = await DailySupervisorReport.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'reviewed_by_admin',
          adminRemarks,
        },
      },
      { new: true }
    ).populate('supervisorId', 'name');
    if (!report) return fail(res, 'Daily report not found', 404);
    emitRealtimeEvent({
      event: 'report:updated',
      data: { action: 'daily_report_reviewed', report },
      roles: ['admin', 'service_sup'],
    });
    if (report.supervisorId?._id || report.supervisorId) {
      notify({
        userId: report.supervisorId?._id || report.supervisorId,
        title: `Daily Report Reviewed (${report.reportCode})`,
        body: adminRemarks
          ? `Admin remarks: ${adminRemarks.slice(0, 140)}`
          : `Main Admin reviewed your report for ${report.reportDate}.`,
        category: 'report',
        subCategory: 'service_daily_reviewed',
        priority: 'normal',
        eventKey: 'report.service_daily_reviewed',
        link: '/service-sup/reports',
        mobileScreen: 'Reports',
        entityType: 'report',
        entityId: report._id,
      }).catch(() => {});
    }
    return ok(res, 'Daily report marked as reviewed', report);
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
    const cancelUserIds = [booking.customerId, booking.assignedTechId].filter(Boolean);
    const cancelFrIds = booking.franchiseId ? [booking.franchiseId] : [];
    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: cancelUserIds,
      franchiseIds: cancelFrIds,
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'job:cancelled',
      data: booking,
      userIds: cancelUserIds,
      franchiseIds: cancelFrIds,
      roles: ['admin', 'service_sup'],
    });
    if (booking.assignedTechId) {
      notify({
        userId: booking.assignedTechId,
        franchiseId: booking.franchiseId || null,
        title: `Job Cancelled (${booking.bookingCode})`,
        body: `Booking ${booking.bookingCode} has been cancelled by the customer.`,
        category: 'booking',
        subCategory: 'booking_cancelled',
        priority: 'high',
        eventKey: 'booking.cancelled_tech',
        link: '/technician-portal/jobs',
        mobileScreen: 'Jobs',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    if (booking.franchiseId) {
      const fr = await Franchise.findById(booking.franchiseId).select('ownerId').lean().catch(() => null);
      if (fr?.ownerId) {
        notify({
          userId: fr.ownerId,
          franchiseId: booking.franchiseId,
          title: `Booking Cancelled (${booking.bookingCode})`,
          body: `Customer cancelled booking ${booking.bookingCode}. Reason: ${booking.cancellationReason}`,
          category: 'booking',
          subCategory: 'booking_cancelled',
          priority: 'high',
          eventKey: 'booking.cancelled_franchise',
          link: '/franchise-portal/bookings',
          mobileScreen: 'Bookings',
          entityType: 'booking',
          entityId: booking._id,
        }).catch(() => {});
      }
    }
    notify({
      targetRole: 'service_sup',
      franchiseId: booking.franchiseId || null,
      title: `Booking Cancelled (${booking.bookingCode})`,
      body: `Customer cancelled ${booking.bookingCode}: ${booking.cancellationReason}`,
      category: 'booking',
      subCategory: 'booking_cancelled_ops',
      priority: 'normal',
      eventKey: 'booking.cancelled_ops',
      link: '/admin-portal/bookings',
      mobileScreen: 'Bookings',
      entityType: 'booking',
      entityId: booking._id,
    }).catch(() => {});
    return ok(res, 'Booking cancelled', booking);
  } catch (err) {
    return fail(res, err.message || 'Failed to cancel booking', 500);
  }
});

// Customer: Reschedule booking date/time slot (never changes franchiseId)
router.patch('/bookings/:id/reschedule', authorizeRoles('customer'), async (req, res) => {
  try {
    const booking = await ServiceBooking.findOne({ _id: req.params.id, customerId: req.user._id });
    if (!booking) return fail(res, 'Booking not found', 404);
    if (['completed', 'delivered', 'cancelled'].includes(booking.status)) {
      return fail(res, 'This booking can no longer be rescheduled', 400);
    }
    const scheduledDate = String(req.body?.scheduledDate || req.body?.date || '').trim();
    const timeSlot = String(req.body?.timeSlot || req.body?.slot || '').trim();
    if (!scheduledDate || !timeSlot) {
      return fail(res, 'New date and time slot are required', 400);
    }
    const conflict = await ServiceBooking.findOne({
      _id: { $ne: booking._id },
      franchiseId: booking.franchiseId,
      scheduledDate,
      timeSlot,
      status: { $nin: ['cancelled', 'awaiting_payment'] },
    }).lean();
    if (conflict) {
      return fail(res, 'Selected time slot is already booked. Please choose another slot.', 409);
    }
    booking.scheduledDate = scheduledDate;
    booking.timeSlot = timeSlot;
    await booking.save();
    emitRealtimeEvent({
      event: 'booking:updated',
      data: booking,
      userIds: [booking.customerId, booking.assignedTechId].filter(Boolean),
      franchiseIds: booking.franchiseId ? [booking.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });
    if (booking.assignedTechId) {
      notify({
        userId: booking.assignedTechId,
        franchiseId: booking.franchiseId || null,
        title: `Booking Rescheduled (${booking.bookingCode})`,
        body: `New slot: ${scheduledDate} at ${timeSlot}.`,
        category: 'booking',
        subCategory: 'booking_rescheduled',
        priority: 'high',
        eventKey: 'booking.rescheduled_tech',
        link: '/technician-portal/jobs',
        mobileScreen: 'Jobs',
        entityType: 'booking',
        entityId: booking._id,
      }).catch(() => {});
    }
    if (booking.franchiseId) {
      const fr = await Franchise.findById(booking.franchiseId).select('ownerId').lean().catch(() => null);
      if (fr?.ownerId) {
        notify({
          userId: fr.ownerId,
          franchiseId: booking.franchiseId,
          title: `Booking Rescheduled (${booking.bookingCode})`,
          body: `${booking.bookingCode} moved to ${scheduledDate} (${timeSlot}).`,
          category: 'booking',
          subCategory: 'booking_rescheduled',
          priority: 'high',
          eventKey: 'booking.rescheduled_franchise',
          link: '/franchise-portal/bookings',
          mobileScreen: 'Bookings',
          entityType: 'booking',
          entityId: booking._id,
        }).catch(() => {});
      }
    }
    return ok(res, 'Booking rescheduled successfully', booking);
  } catch (err) {
    return fail(res, err.message || 'Failed to reschedule booking', 500);
  }
});

export default router;
