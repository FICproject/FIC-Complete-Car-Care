import express from 'express';
import { verifyJWT, authorizeRoles, ok, fail } from '../middleware/auth.js';
import { Franchise } from '../models/Franchise.js';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { FranchiseService } from '../models/FranchiseService.js';
import { EmergencyBooking } from '../models/EmergencyBooking.js';
import { StoreOrder } from '../models/StoreOrder.js';
import { User } from '../models/User.js';
import Inventory from '../models/Inventory.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import { InsuranceLead } from '../models/InsuranceLead.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import { notify } from '../services/notificationService.js';

const router = express.Router();

// All routes protected by JWT + franchise_owner (or admin)
router.use(verifyJWT, authorizeRoles('franchise_owner', 'admin'));

// Helper to resolve franchise filter safely
async function resolveOwnerFranchiseId(req) {
  if (req.user.franchiseId) return req.user.franchiseId;
  if (req.user.role === 'franchise_owner') {
    const owned = await Franchise.findOne({ ownerId: req.user._id }).select('_id').lean();
    return owned?._id || null;
  }
  return null;
}

async function resolveFranchiseScope(req) {
  const fId = await resolveOwnerFranchiseId(req);
  if (req.user.role === 'franchise_owner') {
    return fId ? { franchiseId: fId } : { _id: null };
  }
  return fId ? { franchiseId: fId } : {};
}

function computeFranchiseKpis({ bookings = [], staff = [], inventory = [], servicesCount = 0, emergencies = [], storeOrders = [] }) {
  const technicians = staff.filter((s) => s.role === 'technician');
  const availableTechnicians = technicians.filter(
    (t) => t.isActive !== false && t.accountStatus !== 'suspended' && t.accountStatus !== 'dismissed' && t.isOnDuty !== false
  );
  const activeStatuses = new Set(['assigned', 'accepted', 'in_progress', 'qc_pending', 'rework_required']);
  const completedStatuses = new Set(['completed', 'delivered']);
  const pendingStatuses = new Set(['booked', 'pending', 'awaiting_payment']);

  const revenue = bookings.reduce((sum, b) => {
    if (b.status === 'cancelled') return sum;
    return sum + Number(b.totalAmount || b.price || 0);
  }, 0);
  const collectedAmount = bookings.reduce((sum, b) => sum + Number(b.advancePaid || 0) + (b.balancePaid ? Number(b.balanceDue || 0) : 0), 0);
  const pendingPayments = bookings.reduce((sum, b) => {
    if (b.status === 'cancelled') return sum;
    if (b.paymentStatus === 'PAID' || b.paymentStatus === 'paid') return sum;
    return sum + Math.max(0, Number(b.balanceDue ?? (Number(b.totalAmount || b.price || 0) - Number(b.advancePaid || 0))));
  }, 0);

  return {
    totalBookings: bookings.length,
    pendingBookings: bookings.filter((b) => pendingStatuses.has(b.status)).length,
    confirmedBookings: bookings.filter((b) => b.status === 'confirmed').length,
    activeJobs: bookings.filter((b) => activeStatuses.has(b.status)).length,
    completedJobs: bookings.filter((b) => completedStatuses.has(b.status)).length,
    cancelledBookings: bookings.filter((b) => b.status === 'cancelled').length,
    totalTechnicians: technicians.length,
    availableTechnicians: availableTechnicians.length,
    totalServices: servicesCount,
    lowStockAlerts: inventory.filter((item) => Number(item.stock ?? item.quantity ?? 0) <= Number(item.minStock ?? item.reorderLevel ?? 5)).length,
    emergencyBookings: emergencies.length,
    activeEmergencies: emergencies.filter((e) => !['resolved', 'completed', 'cancelled'].includes(e.status)).length,
    revenue,
    collectedAmount,
    pendingPayments,
    storeOrders: storeOrders.length,
    pendingStoreOrders: storeOrders.filter((o) => ['pending_verification', 'pending', 'processing'].includes(o.status)).length,
  };
}

// GET /api/v1/franchise/dashboard & /api/v1/franchise/dashboard-summary
router.get(['/dashboard', '/dashboard-summary'], async (req, res) => {
  try {
    const fId = await resolveOwnerFranchiseId(req);
    if (req.user.role === 'franchise_owner' && !fId) {
      return fail(res, 'No franchise linked to this account', 403);
    }
    const filter = fId ? { franchiseId: fId } : {};
    const [franchise, bookings, staff, inventory, servicesCount, emergencies, storeOrders] = await Promise.all([
      fId ? Franchise.findById(fId).lean() : null,
      ServiceBooking.find(filter)
        .select('-qcPhotos -beforeImages -afterImages -inspectionLogs')
        .populate('customerId', 'name phone email')
        .populate('assignedTechId', 'name phone employeeCode')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      User.find(fId ? { franchiseId: fId, role: { $in: ['technician', 'service_sup'] } } : { role: 'technician' })
        .select('-passwordHash')
        .lean(),
      Inventory.find(filter).lean(),
      FranchiseService.countDocuments(filter),
      EmergencyBooking.find(filter).sort({ createdAt: -1 }).limit(50).lean(),
      StoreOrder.find(filter).sort({ createdAt: -1 }).limit(50).lean(),
    ]);

    const kpis = computeFranchiseKpis({ bookings, staff, inventory, servicesCount, emergencies, storeOrders });

    return ok(res, 'Franchise dashboard loaded', {
      franchise,
      bookings,
      staff,
      inventory,
      emergencies,
      storeOrders,
      kpis,
    });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// GET /api/v1/franchise/reports
router.get('/reports', async (req, res) => {
  try {
    const fId = await resolveOwnerFranchiseId(req);
    if (req.user.role === 'franchise_owner' && !fId) {
      return fail(res, 'No franchise linked to this account', 403);
    }
    const filter = fId ? { franchiseId: fId } : {};
    const [bookings, staff, inventory, emergencies, storeOrders, servicesCount] = await Promise.all([
      ServiceBooking.find(filter).populate('assignedTechId', 'name employeeCode').lean(),
      User.find(fId ? { franchiseId: fId, role: 'technician' } : { role: 'technician' }).select('-passwordHash').lean(),
      Inventory.find(filter).select('stock quantity minThreshold reorderLevel').lean(),
      EmergencyBooking.find(filter).lean(),
      StoreOrder.find(filter).lean(),
      FranchiseService.countDocuments(filter),
    ]);

    const kpis = computeFranchiseKpis({ bookings, staff, inventory, servicesCount, emergencies, storeOrders });
    const completionRate = kpis.totalBookings > 0 ? Math.round((kpis.completedJobs / kpis.totalBookings) * 100) : 0;
    const cancellationRate = kpis.totalBookings > 0 ? Math.round((kpis.cancelledBookings / kpis.totalBookings) * 100) : 0;
    const avgTicketSize = kpis.totalBookings > 0 ? Math.round(kpis.revenue / Math.max(1, kpis.totalBookings - kpis.cancelledBookings)) : 0;
    const totalProcurementSpend = storeOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);

    const byCategory = {};
    bookings.forEach((b) => {
      const cat = b.servicePackage?.categoryName || b.serviceName || 'General Service';
      byCategory[cat] = byCategory[cat] || { category: cat, count: 0, revenue: 0 };
      byCategory[cat].count += 1;
      if (b.status !== 'cancelled') byCategory[cat].revenue += Number(b.totalAmount || b.price || 0);
    });

    const techPerformance = staff.map((t) => {
      const tid = String(t._id);
      const assigned = bookings.filter((b) => String(b.assignedTechId?._id || b.assignedTechId || '') === tid);
      const completed = assigned.filter((b) => ['completed', 'delivered'].includes(b.status));
      return {
        technicianId: tid,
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
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// GET & PUT/PATCH /api/v1/franchise/center
router.get('/center', async (req, res) => {
  try {
    const fId = await resolveOwnerFranchiseId(req);
    if (!fId) return fail(res, 'No franchise linked to this account', 403);
    const franchise = await Franchise.findById(fId).lean();
    if (!franchise) return fail(res, 'Franchise not found', 404);
    return ok(res, 'Service center profile fetched', franchise);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

async function handleUpdateCenter(req, res) {
  try {
    const fId = await resolveOwnerFranchiseId(req);
    if (!fId) return fail(res, 'No franchise linked to this account', 403);
    const body = req.body || {};
    const updates = {};
    const strFields = ['garageName', 'address', 'city', 'state', 'district', 'pincode', 'phone', 'operatingHours', 'partnerProfile'];
    for (const field of strFields) {
      if (typeof body[field] === 'string' && body[field].trim()) {
        updates[field] = body[field].trim().slice(0, 300);
      }
    }
    if (body.latitude !== undefined && Number.isFinite(Number(body.latitude))) updates.latitude = Number(body.latitude);
    if (body.longitude !== undefined && Number.isFinite(Number(body.longitude))) updates.longitude = Number(body.longitude);
    if (Array.isArray(body.supportedModes)) {
      updates.supportedModes = body.supportedModes.filter((m) => ['shop_visit', 'doorstep'].includes(m));
    }
    if (typeof body.isOpen === 'boolean') updates.isActive = body.isOpen;

    const updated = await Franchise.findByIdAndUpdate(fId, { $set: updates }, { new: true }).lean();
    if (!updated) return fail(res, 'Franchise not found', 404);

    emitRealtimeEvent({
      event: 'franchise:updated',
      data: updated,
      userIds: updated.ownerId ? [updated.ownerId] : [],
      franchiseIds: [updated._id],
      roles: ['admin', 'service_sup'],
    });
    return ok(res, 'Service center updated', updated);
  } catch (err) {
    return fail(res, err.message, 400);
  }
}
router.put('/center', handleUpdateCenter);
router.patch('/center', handleUpdateCenter);

// GET /api/v1/franchise/inventory
router.get('/inventory', async (req, res) => {
  try {
    const items = await Inventory.find(await resolveFranchiseScope(req)).sort({ updatedAt: -1 }).lean();
    return ok(res, 'Inventory fetched', items);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// POST /api/v1/franchise/inventory
router.post('/inventory', async (req, res) => {
  try {
    const body = req.body || {};
    const ownerFrId = await resolveOwnerFranchiseId(req);
    const targetFranchiseId = req.user.role === 'franchise_owner'
      ? ownerFrId
      : (ownerFrId || body.franchiseId);
    if (!targetFranchiseId) return fail(res, 'Franchise ID is required', 403);

    const productName = String(body.productName || body.name || '').trim();
    const category = String(body.category || 'Consumables').trim();
    if (!productName) return fail(res, 'Product name is required', 400);

    const quantity = Math.max(0, Number(body.quantity ?? body.stock ?? 0));
    const purchasePrice = Math.max(0, Number(body.purchasePrice ?? body.unitPrice ?? body.price ?? 0));
    const minStock = Math.max(0, Number(body.minStock ?? 5));

    const item = await Inventory.create({
      franchiseId: targetFranchiseId,
      productName,
      category,
      description: String(body.description || '').trim(),
      quantity,
      unit: String(body.unit || 'pcs').trim(),
      purchasePrice,
      supplier: String(body.supplier || 'FIC Central Supply').trim(),
      minStock,
      movements: [{ type: 'add', qty: quantity, note: 'Initial stock', actor: req.user._id }],
    });
    emitRealtimeEvent({
      event: 'inventory:updated',
      data: { action: 'created', item },
      franchiseIds: [targetFranchiseId],
      roles: ['admin', 'service_sup'],
    });
    return ok(res, 'Inventory item added', item, 201);
  } catch (err) {
    return fail(res, err.message, 400);
  }
});

// PATCH /api/v1/franchise/inventory/:id
router.patch('/inventory/:id', async (req, res) => {
  try {
    const item = await Inventory.findById(req.params.id);
    if (!item) return fail(res, 'Inventory item not found', 404);
    const ownerFrId = await resolveOwnerFranchiseId(req);
    if (
      req.user.role === 'franchise_owner' &&
      (!ownerFrId || String(item.franchiseId) !== String(ownerFrId))
    ) {
      return fail(res, 'Forbidden: Inventory item belongs to another franchise', 403);
    }
    const body = req.body || {};
    if (body.stock !== undefined && Number.isFinite(Number(body.stock))) {
      const nextQty = Math.max(0, Number(body.stock));
      const delta = nextQty - Number(item.quantity || 0);
      item.quantity = nextQty;
      item.movements.push({
        type: delta >= 0 ? 'add' : 'usage',
        qty: Math.abs(delta),
        note: String(body.note || 'Stock set directly').trim(),
        actor: req.user._id,
      });
    } else if (body.delta !== undefined) {
      const delta = Number(body.delta ?? 0);
      const moveType = ['add', 'usage', 'damaged', 'procurement'].includes(body.type) ? body.type : (delta >= 0 ? 'add' : 'usage');
      item.quantity = Math.max(0, Number(item.quantity || 0) + delta);
      item.movements.push({
        type: moveType,
        qty: Math.abs(delta),
        note: String(body.note || 'Stock adjustment').trim(),
        actor: req.user._id,
      });
    }
    if (body.unitPrice !== undefined && Number.isFinite(Number(body.unitPrice))) {
      item.purchasePrice = Math.max(0, Number(body.unitPrice));
    }
    if (body.purchasePrice !== undefined && Number.isFinite(Number(body.purchasePrice))) {
      item.purchasePrice = Math.max(0, Number(body.purchasePrice));
    }
    if (body.minStock !== undefined && Number.isFinite(Number(body.minStock))) {
      item.minStock = Math.max(0, Number(body.minStock));
    }
    if (typeof body.productName === 'string' && body.productName.trim()) {
      item.productName = body.productName.trim();
    }
    await item.save();
    emitRealtimeEvent({
      event: 'inventory:updated',
      data: { action: 'updated', item },
      franchiseIds: [item.franchiseId],
      roles: ['admin', 'service_sup'],
    });
    if (Number(item.minStock || 0) > 0 && Number(item.quantity || 0) <= Number(item.minStock || 0)) {
      const fr = await Franchise.findById(item.franchiseId).select('ownerId').lean().catch(() => null);
      if (fr?.ownerId) {
        const dayKey = new Date().toISOString().slice(0, 10);
        notify({
          userId: fr.ownerId,
          franchiseId: item.franchiseId,
          title: `Low Stock Alert: ${item.productName}`,
          body: `Only ${item.quantity} unit(s) remaining (reorder threshold: ${item.minStock}).`,
          category: 'store',
          subCategory: 'low_stock',
          priority: 'high',
          eventKey: 'inventory.low_stock',
          link: '/franchise-portal/inventory',
          mobileScreen: 'Inventory',
          entityType: 'inventory',
          entityId: item._id,
          dedupeKey: `low_stock:${item._id}:${dayKey}`,
          dedupeWindowMs: 24 * 60 * 60 * 1000,
        }).catch(() => {});
      }
    }
    return ok(res, 'Inventory stock updated', item);
  } catch (err) {
    return fail(res, err.message, 400);
  }
});

// GET /api/v1/franchise/procurement
router.get('/procurement', async (req, res) => {
  try {
    const orders = await PurchaseOrder.find(await resolveFranchiseScope(req)).sort({ createdAt: -1 }).lean();
    return ok(res, 'Purchase orders fetched', orders);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// POST /api/v1/franchise/procurement
router.post('/procurement', async (req, res) => {
  try {
    const body = req.body || {};
    const ownerFrId = await resolveOwnerFranchiseId(req);
    const targetFranchiseId = req.user.role === 'franchise_owner'
      ? ownerFrId
      : (ownerFrId || body.franchiseId);
    if (!targetFranchiseId) return fail(res, 'Franchise ID is required', 403);

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) return fail(res, 'At least one procurement item is required', 400);

    const items = rawItems.map((it) => ({
      productName: String(it.productName || it.name || 'Item').trim(),
      category: String(it.category || 'Consumables').trim(),
      qty: Math.max(1, Number(it.qty || 1)),
      unitPrice: Math.max(0, Number(it.unitPrice ?? it.price ?? 0)),
    }));
    const totalAmount = items.reduce((sum, it) => sum + it.qty * it.unitPrice, 0);

    const order = await PurchaseOrder.create({
      franchiseId: targetFranchiseId,
      orderNumber: `PO-${Date.now().toString().slice(-6)}`,
      items,
      totalAmount,
      supplier: String(body.supplier || 'FIC Central Procurement').trim(),
      status: 'Submitted',
    });
    emitRealtimeEvent({
      event: 'order:created',
      data: { kind: 'procurement_po', order },
      franchiseIds: [targetFranchiseId],
      roles: ['admin', 'service_sup'],
    });
    return ok(res, 'Purchase order created', order, 201);
  } catch (err) {
    return fail(res, err.message, 400);
  }
});

// GET /api/v1/franchise/insurance
router.get('/insurance', async (req, res) => {
  try {
    const leads = await InsuranceLead.find(await resolveFranchiseScope(req)).sort({ createdAt: -1 }).lean();
    return ok(res, 'Insurance enquiries fetched', leads);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
