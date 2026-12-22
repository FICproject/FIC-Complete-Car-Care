import express from 'express';
import { StoreProduct } from '../models/StoreProduct.js';
import { StoreOrder } from '../models/StoreOrder.js';
import { MasterPaymentLedger } from '../models/MasterPaymentLedger.js';
import { ok, fail, verifyJWT, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();
router.use(verifyJWT);

router.get('/store/products', async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { isActive: true };
    const products = await StoreProduct.find(filter).sort({ category: 1, name: 1 });
    return ok(res, 'Store products fetched', products);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

function pickProductFields(body = {}) {
  const allowed = ['name', 'sku', 'category', 'description', 'unitPrice', 'price', 'stockQty', 'minStockQty', 'unit', 'imageUrl', 'isActive'];
  const out = {};
  for (const key of allowed) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  return out;
}

router.post('/store/products', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const product = await StoreProduct.create({ ...pickProductFields(req.body), updatedBy: req.user._id });
    return ok(res, 'Product added to procurement catalog', product, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/store/products/:id', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const updated = await StoreProduct.findByIdAndUpdate(
      req.params.id,
      { ...pickProductFields(req.body), updatedBy: req.user._id },
      { new: true }
    );
    if (!updated) return fail(res, 'Product not found', 404);
    return ok(res, 'Product updated', updated);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.patch('/store/products/:id/stock', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const product = await StoreProduct.findById(req.params.id);
    if (!product) return fail(res, 'Product not found', 404);

    if (req.body.stockQty !== undefined) {
      product.stockQty = Math.max(0, Number(req.body.stockQty));
    } else if (req.body.adjustment !== undefined) {
      product.stockQty = Math.max(0, product.stockQty + Number(req.body.adjustment));
    }
    product.updatedBy = req.user._id;
    await product.save();
    return ok(res, 'Stock quantity updated', product);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/store/orders', authorizeRoles('admin', 'service_sup', 'franchise_owner', 'franchise'), async (req, res) => {
  try {
    const filter = ['franchise_owner', 'franchise'].includes(req.user.role) ? { franchiseId: req.user.franchiseId } : {};
    const orders = await StoreOrder.find(filter)
      .populate('franchiseId', 'garageName franchiseCode')
      .sort({ createdAt: -1 });
    return ok(res, 'Store orders fetched', orders);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/store/orders', authorizeRoles('franchise_owner', 'franchise', 'admin', 'service_sup'), async (req, res) => {
  try {
    const { items, paymentRef } = req.body || {};
    if (!Array.isArray(items) || !items.length || !paymentRef) {
      return fail(res, 'Cart items and payment reference are required');
    }

    const verifiedItems = [];
    let totalAmount = 0;
    for (const item of items) {
      const qty = Math.floor(Number(item.qty));
      if (!Number.isFinite(qty) || qty < 1) {
        return fail(res, 'Each item quantity must be at least 1', 400);
      }
      const prod = await StoreProduct.findById(item.productId);
      if (!prod || !prod.isActive) return fail(res, `Product ${item.name || ''} is unavailable`, 400);
      if (qty > prod.stockQty) {
        return fail(res, `Insufficient stock for ${prod.name}. Available: ${prod.stockQty}`, 400);
      }
      const unitPrice = Math.max(0, Number(prod.unitPrice ?? prod.price ?? 0));
      verifiedItems.push({
        productId: prod._id,
        name: prod.name,
        qty,
        unitPrice,
      });
      totalAmount += unitPrice * qty;
    }

    const count = await StoreOrder.countDocuments();
    let fId = ['franchise_owner', 'franchise'].includes(req.user.role)
      ? req.user.franchiseId
      : (req.user.franchiseId || req.body.franchiseId);
    if (!fId && ['franchise_owner', 'franchise'].includes(req.user.role)) {
      const { Franchise } = await import('../models/Franchise.js');
      const owned = await Franchise.findOne({ ownerId: req.user._id }).select('_id');
      fId = owned?._id || null;
    }
    if (!fId) return fail(res, 'Franchise ID is required for procurement orders', 403);

    const order = await StoreOrder.create({
      orderCode: `ORD-2026-${102 + count}`,
      franchiseId: fId,
      orderedBy: req.user._id,
      items: verifiedItems,
      totalAmount,
      paymentRef: String(paymentRef).trim().slice(0, 120),
      status: 'pending_verification',
    });
    return ok(res, 'Procurement order submitted', order, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

const ALLOWED_ORDER_STATUSES = new Set(['pending_verification', 'processing', 'dispatched', 'delivered', 'cancelled', 'rejected']);

router.patch('/store/orders/:id', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!ALLOWED_ORDER_STATUSES.has(status)) return fail(res, 'Invalid order status', 400);
    const order = await StoreOrder.findById(req.params.id);
    if (!order) return fail(res, 'Order not found', 404);

    const prevStatus = order.status;
    order.status = status;
    await order.save();

    if (prevStatus === 'pending_verification' && (status === 'dispatched' || status === 'processing')) {
      for (const item of order.items) {
        await StoreProduct.findByIdAndUpdate(item.productId, { $inc: { stockQty: -Number(item.qty) } });
      }
      const ledgerCount = await MasterPaymentLedger.countDocuments();
      await MasterPaymentLedger.create({
        txnCode: `TXN-2026-${String(ledgerCount + 1).padStart(4, '0')}`,
        direction: 'credit',
        category: 'procurement_order',
        referenceType: 'StoreOrders',
        referenceId: order._id,
        referenceCode: order.orderCode,
        userId: order.orderedBy,
        userRole: 'franchise_owner',
        franchiseId: order.franchiseId,
        grossAmount: order.totalAmount,
        royaltyAmount: 0,
        netAmount: order.totalAmount,
        gatewayOrBankRef: order.paymentRef,
        settlementStatus: 'collected_in_fic',
        notes: `Procurement order ${order.orderCode} verified & dispatched`,
      });
    }

    return ok(res, 'Order status updated', order);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
