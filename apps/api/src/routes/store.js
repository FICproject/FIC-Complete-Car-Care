import express from 'express';
import { StoreProduct } from '../models/StoreProduct.js';
import { StoreOrder } from '../models/StoreOrder.js';
import { MasterPaymentLedger } from '../models/MasterPaymentLedger.js';
import { Notification } from '../models/SupportAndAudit.js';
import { ok, fail, verifyJWT, authorizeRoles } from '../middleware/auth.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import { dispatchPushToTargets } from '../utils/pushService.js';

const router = express.Router();
router.use(verifyJWT);

router.get('/store/products', async (req, res) => {
  try {
    const filter = ['admin', 'service_sup'].includes(req.user.role) ? {} : { isActive: true };
    const products = await StoreProduct.find(filter).sort({ category: 1, name: 1 });
    return ok(res, 'Store products fetched', products);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

function pickProductFields(body = {}) {
  const allowed = ['name', 'sku', 'brand', 'category', 'description', 'b2bPrice', 'mrp', 'gstPercent', 'unitPrice', 'price', 'stockQty', 'lowStockThreshold', 'minOrderQty', 'warrantyMonths', 'unit', 'imageUrl', 'isActive'];
  const out = {};
  for (const key of allowed) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  if (out.b2bPrice === undefined && out.unitPrice !== undefined) out.b2bPrice = Number(out.unitPrice);
  if (out.b2bPrice === undefined && out.price !== undefined) out.b2bPrice = Number(out.price);
  return out;
}

router.post('/store/products', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const product = await StoreProduct.create({ ...pickProductFields(req.body), updatedBy: req.user._id });
    emitRealtimeEvent({ event: 'inventory:updated', data: { scope: 'store', action: 'created', product }, roles: ['admin', 'service_sup', 'franchise_owner'] });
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
    emitRealtimeEvent({ event: 'inventory:updated', data: { scope: 'store', action: 'updated', product: updated }, roles: ['admin', 'service_sup', 'franchise_owner'] });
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
    emitRealtimeEvent({ event: 'inventory:updated', data: { scope: 'store', action: 'stock', product }, roles: ['admin', 'service_sup', 'franchise_owner'] });
    return ok(res, 'Stock quantity updated', product);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/store/orders', authorizeRoles('admin', 'service_sup', 'franchise_owner', 'franchise'), async (req, res) => {
  try {
    let filter = {};
    if (['franchise_owner', 'franchise'].includes(req.user.role)) {
      let fId = req.user.franchiseId;
      if (!fId) {
        const { Franchise } = await import('../models/Franchise.js');
        const owned = await Franchise.findOne({ ownerId: req.user._id }).select('_id');
        fId = owned?._id || null;
      }
      filter = fId ? { franchiseId: fId } : { _id: null };
    }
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
    const cleanRef = String(paymentRef || '').trim().slice(0, 120);
    if (!Array.isArray(items) || !items.length) {
      return fail(res, 'At least one cart item is required', 400);
    }
    if (!cleanRef || cleanRef.length < 4) {
      return fail(res, 'A valid payment reference is required', 400);
    }

    const dupOrder = await StoreOrder.findOne({ paymentRef: cleanRef }).lean();
    if (dupOrder) {
      return fail(res, `Duplicate payment reference "${cleanRef}" already submitted for order ${dupOrder.orderCode}`, 409);
    }

    const verifiedItems = [];
    let subtotal = 0;
    let gstAmount = 0;
    for (const item of items) {
      const qty = Math.floor(Number(item.qty ?? item.quantity));
      if (!Number.isFinite(qty) || qty < 1) {
        return fail(res, 'Each item quantity must be at least 1', 400);
      }
      const prodId = item.productId || item._id;
      const prod = prodId ? await StoreProduct.findById(prodId) : null;
      if (!prod || !prod.isActive) return fail(res, `Product ${item.name || ''} is unavailable`, 400);
      const moq = Math.max(1, Number(prod.minOrderQty || 1));
      if (qty < moq) {
        return fail(res, `Minimum order quantity for ${prod.name} is ${moq}`, 400);
      }
      if (qty > prod.stockQty) {
        return fail(res, `Insufficient stock for ${prod.name}. Available: ${prod.stockQty}`, 400);
      }
      const unitPrice = Math.max(0, Number(prod.b2bPrice ?? prod.unitPrice ?? prod.price ?? 0));
      const gstRate = Number.isFinite(Number(prod.gstPercent)) ? Number(prod.gstPercent) : 18;
      const lineSub = unitPrice * qty;
      const lineGst = Math.round((lineSub * gstRate) / 100);
      verifiedItems.push({
        productId: prod._id,
        name: prod.name,
        sku: prod.sku || '',
        qty,
        unitPrice,
      });
      subtotal += lineSub;
      gstAmount += lineGst;
    }

    const deliveryCharge = subtotal > 0 && subtotal < 15000 ? 450 : 0;
    const totalAmount = subtotal + gstAmount + deliveryCharge;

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
      paymentRef: cleanRef,
      status: 'pending_verification',
    });

    await Notification.create({
      targetRole: 'admin',
      title: `New Store Order (${order.orderCode})`,
      body: `Franchise procurement order worth ₹${totalAmount.toLocaleString('en-IN')} awaiting verification (Ref: ${cleanRef}).`,
      type: 'payment',
    }).catch(() => {});
    dispatchPushToTargets({
      targetRole: 'service_sup',
      title: `New Store Order (${order.orderCode})`,
      body: `Franchise order worth ₹${totalAmount.toLocaleString('en-IN')} awaiting verification.`,
      category: 'approval',
      priority: 'high',
    }).catch(() => {});

    emitRealtimeEvent({
      event: 'order:created',
      data: { order, subtotal, gstAmount, deliveryCharge, totalAmount },
      userIds: [req.user._id],
      franchiseIds: [fId],
      roles: ['admin', 'service_sup'],
    });
    emitRealtimeEvent({
      event: 'notification:created',
      data: { title: `New Store Order (${order.orderCode})` },
      roles: ['admin', 'service_sup'],
    });

    return ok(res, 'Procurement order submitted', {
      ...order.toObject(),
      subtotal,
      gstAmount,
      deliveryCharge,
    }, 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

const ALLOWED_ORDER_STATUSES = new Set(['pending_verification', 'processing', 'dispatched', 'delivered', 'cancelled', 'rejected']);

router.patch('/store/orders/:id', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const status = String(req.body?.status || '').trim().toLowerCase();
    if (!ALLOWED_ORDER_STATUSES.has(status)) return fail(res, 'Invalid order status', 400);
    const order = await StoreOrder.findById(req.params.id);
    if (!order) return fail(res, 'Order not found', 404);

    const prevStatus = order.status;
    order.status = status;
    await order.save();

    if (prevStatus === 'pending_verification' && (status === 'dispatched' || status === 'processing')) {
      for (const item of order.items) {
        const updatedProd = await StoreProduct.findByIdAndUpdate(
          item.productId,
          { $inc: { stockQty: -Number(item.qty) } },
          { new: true }
        );
        if (updatedProd) {
          emitRealtimeEvent({
            event: 'inventory:updated',
            data: { scope: 'store', action: 'stock', product: updatedProd },
            roles: ['admin', 'service_sup', 'franchise_owner'],
          });
        }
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
        notes: `Procurement order ${order.orderCode} verified & ${status}`,
      }).catch(() => {});

      emitRealtimeEvent({
        event: 'payment:completed',
        data: { kind: 'store_order', orderId: String(order._id), orderCode: order.orderCode, amount: order.totalAmount, paymentRef: order.paymentRef },
        userIds: order.orderedBy ? [order.orderedBy] : [],
        franchiseIds: order.franchiseId ? [order.franchiseId] : [],
        roles: ['admin', 'service_sup'],
      });
    }

    await Notification.create({
      userId: order.orderedBy || null,
      targetRole: 'franchise_owner',
      title: `Store Order ${order.orderCode} ${status.replace(/_/g, ' ')}`,
      body: `Your parts store order ${order.orderCode} status is now ${status.replace(/_/g, ' ')}.`,
      type: 'order_update',
    }).catch(() => {});
    if (order.orderedBy) {
      dispatchPushToTargets({
        userId: order.orderedBy,
        title: `Store Order ${order.orderCode} ${status.replace(/_/g, ' ')}`,
        body: `Your parts store order ${order.orderCode} status is now ${status.replace(/_/g, ' ')}.`,
        category: 'service',
        priority: 'high',
      }).catch(() => {});
    }

    emitRealtimeEvent({
      event: 'order:updated',
      data: order,
      userIds: order.orderedBy ? [order.orderedBy] : [],
      franchiseIds: order.franchiseId ? [order.franchiseId] : [],
      roles: ['admin', 'service_sup'],
    });

    return ok(res, 'Order status updated', order);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
