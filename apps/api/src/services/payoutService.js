import { MasterPaymentLedger } from '../models/MasterPaymentLedger.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { ServiceCatalog } from '../models/ServiceCatalog.js';

/**
 * Snapshot commission math at payment time (single source of truth).
 */
export async function computeCommissionSnapshot({ grossAmount, serviceId }) {
  const settings = (await PlatformSettings.findOne({ singletonKey: 'global_config' })) || {};
  const defaultRate = Number(settings.defaultCommissionRate ?? 10);
  const holdDays = Number(settings.settlementHoldDays ?? 3);

  let appliedCommissionRate = defaultRate;
  if (serviceId) {
    const service = await ServiceCatalog.findById(serviceId).select('commissionRate').lean();
    if (service && typeof service.commissionRate === 'number') {
      appliedCommissionRate = service.commissionRate;
    }
  }

  const gross = Math.max(0, Number(grossAmount || 0));
  const royaltyAmount = Math.round(gross * (appliedCommissionRate / 100));
  const netPayable = gross - royaltyAmount;
  const holdUntil = new Date(Date.now() + holdDays * 24 * 60 * 60 * 1000);

  return {
    grossAmount: gross,
    appliedCommissionRate,
    royaltyAmount,
    netPayable,
    holdUntil,
  };
}

/**
 * Mock payout gateway adapter (drop in RazorpayX / Cashfree Payouts API here).
 */
async function triggerBankPayout({ franchiseId, amount, referenceCount }) {
  const utr = `UTR-FIC-${Date.now()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
  return {
    success: true,
    utr,
    provider: 'mock_gateway',
    franchiseId,
    amount,
    referenceCount,
    processedAt: new Date(),
  };
}

/**
 * Idempotent consolidated payout execution grouped by franchiseId.
 * Uses atomic updateMany locks so no booking can be paid out twice.
 */
export async function runConsolidatedPayouts({ franchiseId = null, triggeredBy = null } = {}) {
  const now = new Date();
  const query = {
    direction: 'credit',
    category: 'service_booking',
    settlementStatus: 'ready_for_dispatch',
    $or: [{ holdUntil: null }, { holdUntil: { $lte: now } }, { eligibleDispatchAt: { $lte: now } }],
  };
  if (franchiseId) query.franchiseId = franchiseId;

  const eligible = await MasterPaymentLedger.find(query).lean();
  if (!eligible.length) return { processedGarages: 0, totalPaid: 0, payouts: [] };

  const byGarage = new Map();
  for (const row of eligible) {
    const gid = String(row.franchiseId || 'unknown');
    if (!byGarage.has(gid)) byGarage.set(gid, []);
    byGarage.get(gid).push(row);
  }

  const results = [];
  let totalPaid = 0;

  for (const [gid, rows] of byGarage.entries()) {
    const ids = rows.map((r) => r._id);

    // Atomic lock: only transition rows still in ready_for_dispatch
    const lockRes = await MasterPaymentLedger.updateMany(
      { _id: { $in: ids }, settlementStatus: 'ready_for_dispatch' },
      { $set: { settlementStatus: 'dispatched', dispatchedAt: now, dispatchedBy: triggeredBy } }
    );
    if (!lockRes.modifiedCount) continue;

    const batchGross = rows.reduce((sum, r) => sum + Number(r.grossAmount || 0), 0);
    const batchRoyalty = rows.reduce((sum, r) => sum + Number(r.royaltyAmount || 0), 0);
    const batchNet = rows.reduce((sum, r) => sum + Number(r.netPayable || r.netAmount || 0), 0);

    const payout = await triggerBankPayout({ franchiseId: gid, amount: batchNet, referenceCount: rows.length });
    const txnCode = `TXN-PO-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;

    await MasterPaymentLedger.create({
      txnCode,
      direction: 'debit',
      category: 'franchise_dispatch',
      referenceType: 'BatchPayout',
      referenceCode: `BATCH-${gid.slice(-4)}-${rows.length}BK`,
      franchiseId: gid === 'unknown' ? null : gid,
      grossAmount: batchGross,
      royaltyAmount: batchRoyalty,
      netAmount: batchNet,
      netPayable: batchNet,
      gatewayOrBankRef: payout.utr,
      settlementStatus: 'dispatched',
      dispatchedAt: now,
      dispatchedBy: triggeredBy,
      notes: `Consolidated payout for ${rows.length} booking(s)`,
    });

    totalPaid += batchNet;
    results.push({ franchiseId: gid, count: rows.length, netPayable: batchNet, utr: payout.utr, txnCode });
  }

  return { processedGarages: results.length, totalPaid, payouts: results };
}
