import express from 'express';
import { EmergencyBooking } from '../models/EmergencyBooking.js';
import { Pincode } from '../models/Pincode.js';
import { Franchise } from '../models/Franchise.js';
import { User } from '../models/User.js';
import { ok, fail, verifyJWT, authorizeRoles } from '../middleware/auth.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import { notify } from '../services/notificationService.js';
import { sanitizeCompletionLocation, sanitizeCompletionPhotos } from '../utils/completionUpload.js';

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
    const customerName = String(body.customerName || req.user?.name || '').trim();
    const customerPhone = String(body.customerPhone || body.phone || req.user?.mobile || req.user?.phone || '').trim();
    const vehicleModel = String(body.vehicleModel || [body.vehicleMake, body.vehicleModel].filter(Boolean).join(' ') || '').trim();
    const locationText = String(body.locationText || body.location || body.address || '').trim();
    const pincode = String(body.pincode || body.pinCode || '').replace(/\D/g, '').slice(0, 6);

    if (!customerName || !customerPhone || !vehicleModel || !locationText) {
      return fail(res, 'Customer name, phone, vehicle model, and location are required');
    }

    const requestedIssue = body.issueType || body.serviceType || '';
    const issueType = ALLOWED_ISSUES.includes(requestedIssue) ? requestedIssue : 'Engine Breakdown';
    const idempotencyKey = String(body.idempotencyKey || req.headers['idempotency-key'] || '').trim().slice(0, 128);
    const vehicleRegNo = String(body.vehicleRegNo || body.vehicleReg || '').trim().toUpperCase();
    const latitude = body.latitude !== undefined && body.latitude !== null && Number.isFinite(Number(body.latitude)) ? Number(body.latitude) : null;
    const longitude = body.longitude !== undefined && body.longitude !== null && Number.isFinite(Number(body.longitude)) ? Number(body.longitude) : null;

    if (idempotencyKey) {
      const existingByKey = await EmergencyBooking.findOne({ idempotencyKey })
        .populate('franchiseId', 'garageName franchiseCode pincode address');
      if (existingByKey) {
        return ok(res, 'Emergency roadside assistance ticket already submitted', existingByKey);
      }
    }

    const twoMinsAgo = new Date(Date.now() - 2 * 60 * 1000);
    const recentDup = await EmergencyBooking.findOne({
      customerPhone,
      issueType,
      vehicleRegNo,
      status: { $in: ['pending', 'accepted', 'dispatched'] },
      createdAt: { $gte: twoMinsAgo },
    }).populate('franchiseId', 'garageName franchiseCode pincode address');
    if (recentDup) {
      return ok(res, 'Duplicate emergency request ignored; returning active ticket', recentDup);
    }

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
      franchiseId,
      status: 'pending',
    });

    const populated = await EmergencyBooking.findById(created._id)
      .populate('franchiseId', 'garageName franchiseCode pincode address');

    emitRealtimeEvent({
      event: 'emergency:created',
      data: populated,
      userIds: populated.customerId ? [populated.customerId] : [],
      franchiseIds: franchiseId ? [franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });

    if (populated.customerId) {
      notify({
        userId: populated.customerId,
        franchiseId,
        title: `SOS Received (${populated.ticketCode})`,
        body: `Your emergency request for ${populated.issueType} has been logged. Help is being dispatched.`,
        category: 'emergency',
        subCategory: 'sos_created',
        priority: 'urgent',
        isCritical: true,
        eventKey: 'emergency.created',
        link: '/account/bookings',
        mobileScreen: 'EmergencyStatus',
        entityType: 'emergency',
        entityId: populated._id,
      }).catch(() => {});
    }
    if (franchiseId) {
      const fr = await Franchise.findById(franchiseId).select('ownerId').lean().catch(() => null);
      if (fr?.ownerId) {
        notify({
          userId: fr.ownerId,
          franchiseId,
          title: `Urgent SOS (${populated.ticketCode})`,
          body: `${populated.issueType} for ${populated.vehicleModel} at ${populated.locationText}.`,
          category: 'emergency',
          subCategory: 'sos_dispatch_needed',
          priority: 'urgent',
          isCritical: true,
          eventKey: 'emergency.created_franchise',
          link: '/franchise-portal/bookings',
          mobileScreen: 'EmergencyDispatch',
          entityType: 'emergency',
          entityId: populated._id,
        }).catch(() => {});
      }
    }
    notify({
      roles: ['admin', 'service_sup'],
      franchiseId,
      title: `SOS Alert (${populated.ticketCode})`,
      body: `${populated.issueType} · ${populated.vehicleModel} · ${populated.locationText}`,
      category: 'emergency',
      subCategory: 'sos_alert',
      priority: 'urgent',
      isCritical: true,
      eventKey: 'emergency.created_ops',
      link: '/admin-portal/bookings',
      mobileScreen: 'EmergencyAlerts',
      entityType: 'emergency',
      entityId: populated._id,
    }).catch(() => {});

    return ok(res, 'Emergency roadside assistance ticket created', populated, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// Protected routes for listing and updating emergency tickets
router.get('/emergency-bookings', verifyJWT, authorizeRoles('customer', 'franchise_owner', 'technician', 'service_sup', 'admin'), async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'franchise_owner') {
      let frId = req.user.franchiseId;
      if (!frId) {
        const fr = await Franchise.findOne({ ownerId: req.user._id }).lean();
        frId = fr?._id || null;
      }
      filter = frId ? { $or: [{ franchiseId: frId }, { franchiseId: null }] } : { _id: null };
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
        (!req.user.franchiseId || !ticket.franchiseId || String(ticket.franchiseId) !== String(req.user.franchiseId))
      ) {
        return fail(res, 'Forbidden: Ticket belongs to another franchise', 403);
      }

      const previousTechId = ticket.assignedTechId ? String(ticket.assignedTechId) : null;
      const { status, assignedTechId, assignedTechName, etaMinutes } = req.body || {};
      let assignedTechDoc = null;
      if (assignedTechId) {
        assignedTechDoc = await User.findById(assignedTechId).select('name phone role franchiseId isActive accountStatus');
        if (!assignedTechDoc || assignedTechDoc.role !== 'technician') {
          return fail(res, 'Assigned technician not found', 404);
        }
        if (!assignedTechDoc.isActive || assignedTechDoc.accountStatus === 'suspended' || assignedTechDoc.accountStatus === 'dismissed') {
          return fail(res, 'Cannot assign to an inactive or suspended technician', 400);
        }
        if (
          req.user.role === 'franchise_owner' &&
          (!assignedTechDoc.franchiseId || !ticket.franchiseId || String(assignedTechDoc.franchiseId) !== String(ticket.franchiseId))
        ) {
          return fail(res, 'Forbidden: Technician belongs to a different franchise', 403);
        }
        ticket.assignedTechId = assignedTechDoc._id;
        ticket.assignedTechName = assignedTechDoc.name;
      } else if (typeof assignedTechName === 'string') {
        ticket.assignedTechName = assignedTechName.trim();
      }
      if (status && ALLOWED_STATUSES.includes(status)) ticket.status = status;
      if (etaMinutes !== undefined && !Number.isNaN(Number(etaMinutes))) {
        ticket.etaMinutes = Math.max(5, Math.min(240, Number(etaMinutes)));
      }

      await ticket.save();
      const populated = await EmergencyBooking.findById(ticket._id)
        .populate('franchiseId', 'garageName franchiseCode pincode address')
        .populate('assignedTechId', 'name phone');

      const newTechId = populated.assignedTechId?._id ? String(populated.assignedTechId._id) : null;
      const isReassigned = Boolean(newTechId && previousTechId && previousTechId !== newTechId);
      const recipients = [populated.customerId, newTechId, ...(isReassigned ? [previousTechId] : [])].filter(Boolean);
      const franchiseIds = populated.franchiseId?._id ? [populated.franchiseId._id] : (ticket.franchiseId ? [ticket.franchiseId] : []);

      emitRealtimeEvent({
        event: 'emergency:updated',
        data: populated,
        userIds: recipients,
        franchiseIds,
        roles: ['admin', 'service_sup'],
      });
      if (newTechId && (isReassigned || !previousTechId)) {
        emitRealtimeEvent({
          event: isReassigned ? 'job:reassigned' : 'emergency:assigned',
          data: {
            emergency: populated,
            bookingId: String(populated._id),
            previousTechId,
            newTechId,
          },
          userIds: recipients,
          franchiseIds,
          roles: ['admin', 'service_sup'],
        });
        notify({
          userId: newTechId,
          franchiseId: populated.franchiseId?._id || ticket.franchiseId || null,
          title: `Emergency Dispatch (${populated.ticketCode})`,
          body: `${populated.issueType} for ${populated.vehicleModel} at ${populated.locationText}.`,
          category: 'emergency',
          subCategory: isReassigned ? 'sos_reassigned' : 'sos_assigned',
          priority: 'urgent',
          isCritical: true,
          eventKey: isReassigned ? 'emergency.reassigned' : 'emergency.assigned',
          link: '/technician-portal/jobs',
          mobileScreen: 'Jobs',
          entityType: 'emergency',
          entityId: populated._id,
        }).catch(() => {});
        if (isReassigned && previousTechId) {
          notify({
            userId: previousTechId,
            franchiseId: populated.franchiseId?._id || ticket.franchiseId || null,
            title: `SOS Reassigned (${populated.ticketCode})`,
            body: `Emergency ticket ${populated.ticketCode} has been reassigned to another technician.`,
            category: 'emergency',
            subCategory: 'sos_unassigned',
            priority: 'high',
            eventKey: 'emergency.unassigned',
            link: '/technician-portal/jobs',
            mobileScreen: 'Jobs',
            entityType: 'emergency',
            entityId: populated._id,
          }).catch(() => {});
        }
        if (populated.customerId) {
          notify({
            userId: populated.customerId,
            franchiseId: populated.franchiseId?._id || ticket.franchiseId || null,
            title: `Technician Dispatched (${populated.ticketCode})`,
            body: `${populated.assignedTechName || 'A roadside technician'} is assigned${populated.etaMinutes ? ` (ETA ~${populated.etaMinutes} mins)` : ''}.`,
            category: 'emergency',
            subCategory: 'sos_dispatched',
            priority: 'urgent',
            isCritical: true,
            eventKey: 'emergency.dispatched',
            link: '/account/bookings',
            mobileScreen: 'EmergencyStatus',
            entityType: 'emergency',
            entityId: populated._id,
          }).catch(() => {});
        }
      }

      return ok(res, 'Emergency ticket updated', populated);
    } catch (err) {
      return fail(res, err.message, 500);
    }
  }
);

router.patch(
  '/emergency-bookings/:id/accept',
  verifyJWT,
  authorizeRoles('technician'),
  async (req, res) => {
    try {
      const ticket = await EmergencyBooking.findById(req.params.id);
      if (!ticket) return fail(res, 'Emergency ticket not found', 404);
      if (!ticket.assignedTechId || String(ticket.assignedTechId) !== String(req.user._id)) {
        return fail(res, 'Forbidden: Emergency job is not assigned to you', 403);
      }
      if (['resolved', 'cancelled'].includes(ticket.status)) {
        return fail(res, `Cannot accept a ${ticket.status} emergency ticket`, 409);
      }
      ticket.status = 'accepted';
      if (!ticket.acceptedAt) ticket.acceptedAt = new Date();
      await ticket.save();
      const populated = await EmergencyBooking.findById(ticket._id)
        .populate('franchiseId', 'garageName franchiseCode pincode address')
        .populate('assignedTechId', 'name phone');
      const franchiseIds = populated.franchiseId?._id ? [populated.franchiseId._id] : [];
      const userIds = [populated.customerId, req.user._id].filter(Boolean);
      emitRealtimeEvent({ event: 'emergency:updated', data: populated, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
      emitRealtimeEvent({ event: 'job:accepted', data: populated, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
      if (populated.customerId) {
        notify({
          userId: populated.customerId,
          franchiseId: populated.franchiseId?._id || null,
          title: `Help On The Way (${populated.ticketCode})`,
          body: `${req.user.name || 'Your technician'} accepted your emergency request.`,
          category: 'emergency',
          subCategory: 'sos_accepted',
          priority: 'urgent',
          isCritical: true,
          eventKey: 'emergency.accepted',
          link: '/account/bookings',
          mobileScreen: 'EmergencyStatus',
          entityType: 'emergency',
          entityId: populated._id,
        }).catch(() => {});
      }
      return ok(res, 'Emergency job accepted', populated);
    } catch (err) {
      return fail(res, err.message, 500);
    }
  }
);

router.patch(
  '/emergency-bookings/:id/complete',
  verifyJWT,
  authorizeRoles('technician'),
  async (req, res) => {
    try {
      const ticket = await EmergencyBooking.findById(req.params.id);
      if (!ticket) return fail(res, 'Emergency ticket not found', 404);
      if (!ticket.assignedTechId || String(ticket.assignedTechId) !== String(req.user._id)) {
        return fail(res, 'Forbidden: Emergency job is not assigned to you', 403);
      }
      if (ticket.status === 'cancelled') return fail(res, 'Cannot complete a cancelled ticket', 409);
      if (ticket.status === 'resolved' && ticket.completedAt) {
        return fail(res, 'Emergency job already completed', 409);
      }
      const body = req.body || {};
      const photos = sanitizeCompletionPhotos(body.completionPhotos || body.photos || body.afterPhotos || body.photoUrl);
      const loc = sanitizeCompletionLocation(body.completionLocation || body.location || { latitude: body.latitude, longitude: body.longitude, address: body.address });
      if (photos.length > 0) ticket.completionPhotos = photos;
      if (loc.latitude !== null && loc.longitude !== null) ticket.completionLocation = loc;
      if (body.completionNotes || body.notes) {
        ticket.completionNotes = String(body.completionNotes || body.notes).trim().slice(0, 600);
      }
      ticket.status = 'resolved';
      ticket.completedAt = new Date();
      if (!ticket.acceptedAt) ticket.acceptedAt = ticket.completedAt;
      await ticket.save();

      const populated = await EmergencyBooking.findById(ticket._id)
        .populate('franchiseId', 'garageName franchiseCode pincode address')
        .populate('assignedTechId', 'name phone');
      const franchiseIds = populated.franchiseId?._id ? [populated.franchiseId._id] : [];
      const userIds = [populated.customerId, req.user._id].filter(Boolean);
      emitRealtimeEvent({ event: 'emergency:updated', data: populated, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
      emitRealtimeEvent({ event: 'job:completed', data: populated, userIds, franchiseIds, roles: ['admin', 'service_sup'] });
      if (populated.customerId) {
        notify({
          userId: populated.customerId,
          franchiseId: populated.franchiseId?._id || null,
          title: `SOS Resolved (${populated.ticketCode})`,
          body: `Your roadside assistance request for ${populated.vehicleModel} is marked resolved.`,
          category: 'emergency',
          subCategory: 'sos_resolved',
          priority: 'high',
          eventKey: 'emergency.resolved',
          link: '/account/bookings',
          mobileScreen: 'EmergencyStatus',
          entityType: 'emergency',
          entityId: populated._id,
        }).catch(() => {});
      }
      notify({
        targetRole: 'service_sup',
        franchiseId: populated.franchiseId?._id || null,
        title: `SOS Resolved (${populated.ticketCode})`,
        body: `${req.user.name || 'Technician'} resolved ${populated.issueType} (${populated.ticketCode}).`,
        category: 'emergency',
        subCategory: 'sos_resolved_ops',
        priority: 'normal',
        eventKey: 'emergency.resolved_ops',
        link: '/admin-portal/bookings',
        mobileScreen: 'EmergencyAlerts',
        entityType: 'emergency',
        entityId: populated._id,
      }).catch(() => {});
      return ok(res, 'Emergency job resolved', populated);
    } catch (err) {
      return fail(res, err.message, 500);
    }
  }
);

export default router;
