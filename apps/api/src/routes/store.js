import express from 'express';
import { StoreProduct } from '../models/StoreProduct.js';
import { StoreOrder } from '../models/StoreOrder.js';
import { ok, fail, verifyJWT, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();
router.use(verifyJWT);

router.get('/store/products', async (req, res) => {
  try {
    const products = await StoreProduct.find({ isActive: true }).sort({ category: 1 });
    return ok(res, 'Store products fetched', products);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/store/products', authorizeRoles('admin'), async (req, res) => {
  try {
    const product = await StoreProduct.create(req.body);
    return ok(res, 'Product added', product, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/store/orders', authorizeRoles('admin', 'franchise_owner'), async (req, res) => {
  try {
    const filter = req.user.role === 'franchise_owner' ? { franchiseId: req.user.franchiseId } : {};
    const orders = await StoreOrder.find(filter)
      .populate('franchiseId', 'garageName franchiseCode')
      .sort({ createdAt: -1 });
    return ok(res, 'Store orders fetched', orders);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/store/orders', authorizeRoles('franchise_owner'), async (req, res) => {
  try {
    const { items, paymentRef } = req.body;
    if (!items?.length || !paymentRef) return fail(res, 'Cart items and payment reference are required');
    const totalAmount = items.reduce((s, i) => s + Number(i.unitPrice) * Number(i.qty), 0);
    const count = await StoreOrder.countDocuments();
    const order = await StoreOrder.create({
      orderCode: `ORD-2026-${102 + count}`,
      franchiseId: req.user.franchiseId,
      orderedBy: req.user._id,
      items,
      totalAmount,
      paymentRef,
      status: 'pending_verification',
    });
    return ok(res, 'Procurement order submitted', order, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/store/orders/:id', authorizeRoles('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const order = await StoreOrder.findByIdAndUpdate(req.params.id, { status }, { new: true });
    return ok(res, 'Order status updated', order);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
