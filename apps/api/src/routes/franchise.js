import express from 'express';
import { verifyJWT, authorizeRoles } from '../middleware/auth.js';
import { Franchise } from '../models/Franchise.js';
import ServiceBooking from '../models/ServiceBooking.js';
import User from '../models/User.js';
import Inventory from '../models/Inventory.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import InsuranceLead from '../models/InsuranceLead.js';

const router = express.Router();

// All routes protected by JWT + franchise_owner (or admin)
router.use(verifyJWT, authorizeRoles('franchise_owner', 'admin'));

// GET /api/v1/franchise/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const fId = req.user.franchiseId;
    const [franchise, bookings, staff, inventory] = await Promise.all([
      fId ? Franchise.findById(fId).lean() : null,
      ServiceBooking.find(fId ? { franchiseId: fId } : {}).sort({ createdAt: -1 }).limit(50).lean(),
      User.find(fId ? { franchiseId: fId, role: { $in: ['technician', 'service_sup'] } } : { role: 'technician' }).select('-password').lean(),
      Inventory.find(fId ? { franchiseId: fId } : {}).lean(),
    ]);

    return res.json({
      success: true,
      message: 'Franchise dashboard loaded',
      data: { franchise, bookings, staff, inventory },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// GET /api/v1/franchise/inventory
router.get('/inventory', async (req, res) => {
  try {
    const filter = req.user.franchiseId ? { franchiseId: req.user.franchiseId } : {};
    const items = await Inventory.find(filter).sort({ updatedAt: -1 }).lean();
    return res.json({ success: true, message: 'Inventory fetched', data: items });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// POST /api/v1/franchise/inventory
router.post('/inventory', async (req, res) => {
  try {
    const item = await Inventory.create({
      ...req.body,
      franchiseId: req.user.franchiseId || req.body.franchiseId,
      movements: [{ type: 'add', qty: req.body.quantity || 0, note: 'Initial stock', actor: req.user._id }],
    });
    return res.status(201).json({ success: true, message: 'Inventory item added', data: item });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message, data: null });
  }
});

// GET /api/v1/franchise/procurement
router.get('/procurement', async (req, res) => {
  try {
    const filter = req.user.franchiseId ? { franchiseId: req.user.franchiseId } : {};
    const orders = await PurchaseOrder.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, message: 'Purchase orders fetched', data: orders });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// POST /api/v1/franchise/procurement
router.post('/procurement', async (req, res) => {
  try {
    const order = await PurchaseOrder.create({
      ...req.body,
      franchiseId: req.user.franchiseId || req.body.franchiseId,
      orderNumber: `PO-${Date.now().toString().slice(-6)}`,
    });
    return res.status(201).json({ success: true, message: 'Purchase order created', data: order });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message, data: null });
  }
});

// GET /api/v1/franchise/insurance
router.get('/insurance', async (req, res) => {
  try {
    const filter = req.user.franchiseId ? { franchiseId: req.user.franchiseId } : {};
    const leads = await InsuranceLead.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, message: 'Insurance enquiries fetched', data: leads });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message, data: null });
  }
});

export default router;
