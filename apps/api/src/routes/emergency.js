import express from 'express';
import { EmergencyBooking } from '../models/EmergencyBooking.js';
import { Pincode } from '../models/Pincode.js';
import { Franchise } from '../models/Franchise.js';
import { ok, fail, verifyJWT, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

const ALLOWED_ISSUES = [
  'Flat Tire',
  'Dead Battery',
  'Engine Breakdown',
  'Towing Needed',
  'Fuel Empty',
  'Key Lockout',
  'Accident Recovery',
  'Other',
];

const ALLOWED_STATUSES = ['pending', 'accepted', 'dispatched', 'in_progress', 'resolved', 'cancelled'];

// Public or authenticated customer creates an emergency roadside ticket
router.post('/emergency-bookings', async (req, res) => {
  try {
    const body = req.body || {};
    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const vehicleModel = String(body.vehicleModel || '').trim();
    const locationText = String(body.locationText || '').trim();
    const pincode = String(body.pincode || '').replace(/\D/g, '').slice(0, 6);

    if (!customerName || !customerPhone || !vehicleModel || !locationText) {
      return fail(res, 'Customer name, phone, vehicle model, and location are required');
    }

    const issueType = ALLOWED_ISSUES.includes(body.issueType) ? body.issueType : 'Engine Breakdown';

    let franchiseId = null;
    if (pincode.length === 6) {
      const pinDoc = await Pincode.findOne({ pincode, isActive: true });
      const mapped = pinDoc?.mappedFranchises?.find((m) => m.franchiseId);
      if (mapped?.franchiseId) {
        franchiseId = mapped.franchiseId;
      } else {
        const exactFranchise = await Franchise.findOne({ pincode, kycStatus: 'verified', isActive: true });
        if (exactFranchise) franchiseId = exactFranchise._id;
      }
    }
    if (!franchiseId) {
      const verified = await Franchise.find({ isActive: true }).sort({ createdAt: 1 }).lean();
      if (verified.length > 0) {
        if (pincode.length === 6) {
          const targetPin = Number(pincode);
          verified.sort((a, b) => Math.abs(Number(a.pincode || 0) - targetPin) - Math.abs(Number(b.pincode || 0) - targetPin));
        }
        franchiseId = verified[0]._id;
      }
    }

    const count = await EmergencyBooking.countDocuments();
    const created = await EmergencyBooking.create({
      ticketCode: `SOS-${2026}-${String(101 + count).padStart(3, '0')}`,
      customerId: body.customerId || null,
      customerName,
      customerPhone,
      vehicleModel,
      vehicleRegNo: String(body.vehicleRegNo || '').trim().toUpperCase(),
      issueType,
      locationText,
      pincode,
      notes: String(body.notes || '').trim(),
      franchiseId,
      status: 'pending',
    });

    const populated = await EmergencyBooking.findById(created._id)
      .populate('franchiseId', 'garageName franchiseCode pincode address');

    return ok(res, 'Emergency roadside assistance ticket created', populated, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Protected routes for listing and updating emergency tickets
router.get('/emergency-bookings', verifyJWT, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'franchise_owner') {
      let frId = req.user.franchiseId;
      if (!frId) {
        const fr = await Franchise.findOne({ ownerId: req.user._id }).lean();
        frId = fr?._id || null;
      }
      if (frId) {
        filter = { $or: [{ franchiseId: frId }, { franchiseId: null }] };
      }
    } else if (req.user.role === 'customer') {
      filter = { $or: [{ customerId: req.user._id }, { customerPhone: req.user.phone }] };
    } else if (req.user.role === 'technician') {
      filter = { assignedTechId: req.user._id };
    }

    const list = await EmergencyBooking.find(filter)
      .populate('franchiseId', 'garageName franchiseCode pincode address')
      .populate('assignedTechId', 'name phone')
      .sort({ createdAt: -1 })
      .limit(100);

    return ok(res, 'Emergency bookings fetched', list);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch(
  '/emergency-bookings/:id/status',
  verifyJWT,
  authorizeRoles('franchise_owner', 'service_sup', 'admin'),
  async (req, res) => {
    try {
      const ticket = await EmergencyBooking.findById(req.params.id);
      if (!ticket) return fail(res, 'Emergency ticket not found', 404);

      if (
        req.user.role === 'franchise_owner' &&
        req.user.franchiseId &&
        ticket.franchiseId &&
        String(ticket.franchiseId) !== String(req.user.franchiseId)
      ) {
        return fail(res, 'Forbidden: Ticket belongs to another franchise', 403);
      }

      const { status, assignedTechId, assignedTechName, etaMinutes } = req.body || {};
      if (status && ALLOWED_STATUSES.includes(status)) ticket.status = status;
      if (assignedTechId) ticket.assignedTechId = assignedTechId;
      if (typeof assignedTechName === 'string') ticket.assignedTechName = assignedTechName.trim();
      if (etaMinutes !== undefined && !Number.isNaN(Number(etaMinutes))) {
        ticket.etaMinutes = Math.max(5, Math.min(240, Number(etaMinutes)));
      }

      await ticket.save();
      const populated = await EmergencyBooking.findById(ticket._id)
        .populate('franchiseId', 'garageName franchiseCode pincode address')
        .populate('assignedTechId', 'name phone');

      return ok(res, 'Emergency ticket updated', populated);
    } catch (err) {
      return fail(res, err.message, 500);
    }
  }
);

export default router;
