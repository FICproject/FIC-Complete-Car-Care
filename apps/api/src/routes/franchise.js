import express from 'express';
import { verifyJWT, authorizeRoles, ok, fail } from '../middleware/auth.js';
import { Franchise } from '../models/Franchise.js';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { User } from '../models/User.js';
import Inventory from '../models/Inventory.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import { InsuranceLead } from '../models/InsuranceLead.js';

const router = express.Router();

// All routes protected by JWT + franchise_owner (or admin)
router.use(verifyJWT, authorizeRoles('franchise_owner', 'admin'));

// Helper to resolve franchise filter safely
function resolveFranchiseScope(req) {
  if (req.user.role === 'franchise_owner') {
    return req.user.franchiseId ? { franchiseId: req.user.franchiseId } : { _id: null };
  }
  return req.user.franchiseId ? { franchiseId: req.user.franchiseId } : {};
}

// GET /api/v1/franchise/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const fId = req.user.role === 'franchise_owner' ? req.user.franchiseId : req.user.franchiseId || null;
    if (req.user.role === 'franchise_owner' && !fId) {
      return fail(res, 'No franchise linked to this account', 403);
    }
    const [franchise, bookings, staff, inventory] = await Promise.all([
      fId ? Franchise.findById(fId).lean() : null,
      ServiceBooking.find(fId ? { franchiseId: fId } : {})
        .populate('customerId', 'name phone email')
        .populate('assignedTechId', 'name phone')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      User.find(fId ? { franchiseId: fId, role: { $in: ['technician', 'service_sup'] } } : { role: 'technician' })
        .select('-passwordHash')
        .lean(),
      Inventory.find(fId ? { franchiseId: fId } : {}).lean(),
    ]);

    return ok(res, 'Franchise dashboard loaded', { franchise, bookings, staff, inventory });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// GET /api/v1/franchise/inventory
router.get('/inventory', async (req, res) => {
  try {
    const items = await Inventory.find(resolveFranchiseScope(req)).sort({ updatedAt: -1 }).lean();
    return ok(res, 'Inventory fetched', items);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// POST /api/v1/franchise/inventory
router.post('/inventory', async (req, res) => {
  try {
    const body = req.body || {};
    const targetFranchiseId = req.user.role === 'franchise_owner'
      ? req.user.franchiseId
      : (req.user.franchiseId || body.franchiseId);
    if (!targetFranchiseId) return fail(res, 'Franchise ID is required', 403);

    const productName = String(body.productName || body.name || '').trim();
    const category = String(body.category || 'Consumables').trim();
    if (!productName) return fail(res, 'Product name is required', 400);

    const quantity = Math.max(0, Number(body.quantity ?? body.stock ?? 0));
    const purchasePrice = Math.max(0, Number(body.purchasePrice ?? body.price ?? 0));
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
    if (
      req.user.role === 'franchise_owner' &&
      (!req.user.franchiseId || String(item.franchiseId) !== String(req.user.franchiseId))
    ) {
      return fail(res, 'Forbidden: Inventory item belongs to another franchise', 403);
    }
    const delta = Number(req.body?.delta ?? 0);
    const moveType = ['add', 'usage', 'damaged', 'procurement'].includes(req.body?.type) ? req.body.type : (delta >= 0 ? 'add' : 'usage');
    item.quantity = Math.max(0, Number(item.quantity || 0) + delta);
    item.movements.push({
      type: moveType,
      qty: Math.abs(delta),
      note: String(req.body?.note || 'Stock adjustment').trim(),
      actor: req.user._id,
    });
    await item.save();
    return ok(res, 'Inventory stock updated', item);
  } catch (err) {
    return fail(res, err.message, 400);
  }
});

// GET /api/v1/franchise/procurement
router.get('/procurement', async (req, res) => {
  try {
    const orders = await PurchaseOrder.find(resolveFranchiseScope(req)).sort({ createdAt: -1 }).lean();
    return ok(res, 'Purchase orders fetched', orders);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// POST /api/v1/franchise/procurement
router.post('/procurement', async (req, res) => {
  try {
    const body = req.body || {};
    const targetFranchiseId = req.user.role === 'franchise_owner'
      ? req.user.franchiseId
      : (req.user.franchiseId || body.franchiseId);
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
    return ok(res, 'Purchase order created', order, 201);
  } catch (err) {
    return fail(res, err.message, 400);
  }
});

// GET /api/v1/franchise/insurance
router.get('/insurance', async (req, res) => {
  try {
    const leads = await InsuranceLead.find(resolveFranchiseScope(req)).sort({ createdAt: -1 }).lean();
    return ok(res, 'Insurance enquiries fetched', leads);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
