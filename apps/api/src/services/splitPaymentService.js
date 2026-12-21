import { ServiceBooking } from '../models/ServiceBooking.js';
import { MasterPaymentLedger } from '../models/MasterPaymentLedger.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { ServiceCatalog } from '../models/ServiceCatalog.js';

export async function calculateSplitAmounts(totalAmount, serviceId = null) {
  const settings = (await PlatformSettings.findOne({ singletonKey: 'global_config' }).lean()) || {};
  const defaultRate = Number(settings.defaultCommissionRate ?? 10);
  let appliedCommissionRate = defaultRate;

  if (serviceId) {
    const svc = await ServiceCatalog.findById(serviceId).select('commissionRate').lean();
    if (svc && typeof svc.commissionRate === 'number') {
      appliedCommissionRate = svc.commissionRate;
    }
  }

  const total = Math.max(0, Number(totalAmount || 0));
  const advanceAmount = Math.round(total * 0.25);
  const balanceAmount = total - advanceAmount;
  const totalRoyaltyAmount = Math.round(total * (appliedCommissionRate / 100));
  const franchiseNetPayable = total - totalRoyaltyAmount;

  return {
    totalAmount: total,
    advanceAmount,
    balanceAmount,
    appliedCommissionRate,
    totalRoyaltyAmount,
    franchiseNetPayable,
  };
}

export async function recordAdvancePayment({ bookingId, txnId, customerId }) {
  const booking = await ServiceBooking.findById(bookingId);
  if (!booking) throw new Error('Booking not found');
  if (booking.advancePaidFlag) {
    throw new Error('25% advance payment has already been completed for this booking');
  }

  const split = await calculateSplitAmounts(
    booking.totalAmount || booking.price,
    booking.servicePackage?.serviceId
  );

  const refTxn = txnId || `ADV-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;

  Object.assign(booking, {
    ...split,
    advancePaid: split.advanceAmount,
    advancePaidFlag: true,
    advanceTxnId: refTxn,
    balanceDue: split.balanceAmount,
    paymentStatus: 'ADVANCE_PAID',
  });
  await booking.save();

  const ledger = await MasterPaymentLedger.create({
    txnCode: `TXN-ADV-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    direction: 'credit',
    category: 'service_booking',
    referenceType: 'ServiceBookings',
    referenceId: booking._id,
    referenceCode: `${booking.bookingCode} • 25% Advance`,
    bookingId: booking._id,
    paymentStage: 'ADVANCE_25',
    userId: customerId || booking.customerId,
    userRole: 'customer',
    franchiseId: booking.franchiseId,
    grossAmount: split.advanceAmount,
    appliedCommissionRate: split.appliedCommissionRate,
    royaltyAmount: 0,
    netAmount: split.advanceAmount,
    netPayable: split.advanceAmount,
    gatewayOrBankRef: refTxn,
    settlementStatus: 'collected_in_fic',
    notes: '25% advance collected on booking checkout (commission applied on full completion)',
  });

  return { booking, ledger };
}

export async function recordBalancePayment({ bookingId, txnId, customerId }) {
  const booking = await ServiceBooking.findById(bookingId);
  if (!booking) throw new Error('Booking not found');
  if (booking.status !== 'completed' && booking.status !== 'delivered') {
    throw new Error('Remaining 75% balance can only be paid after service completion');
  }
  if (booking.balancePaid) {
    throw new Error('75% balance payment has already been completed for this booking');
  }

  const settings = (await PlatformSettings.findOne({ singletonKey: 'global_config' }).lean()) || {};
  const holdDays = Number(settings.settlementHoldDays ?? 3);
  const holdUntil = new Date(Date.now() + holdDays * 24 * 60 * 60 * 1000);

  const totalAmount = Number(booking.totalAmount || booking.price || 0);
  const balanceAmount = Number(booking.balanceAmount || booking.balanceDue || 0);
  const rate = Number(booking.appliedCommissionRate ?? 10);
  // Single commission taken on full booking total once payment is 100% complete
  const totalRoyalty = Number(booking.totalRoyaltyAmount || Math.round(totalAmount * (rate / 100)));
  const refTxn = txnId || `BAL-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;

  booking.balancePaid = true;
  booking.balanceTxnId = refTxn;
  booking.balanceDue = 0;
  booking.paymentStatus = 'FULLY_PAID';
  await booking.save();

  const ledger = await MasterPaymentLedger.create({
    txnCode: `TXN-BAL-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    direction: 'credit',
    category: 'service_booking',
    referenceType: 'ServiceBookings',
    referenceId: booking._id,
    referenceCode: `${booking.bookingCode} • 75% Balance`,
    bookingId: booking._id,
    paymentStage: 'BALANCE_75',
    userId: customerId || booking.customerId,
    userRole: 'customer',
    franchiseId: booking.franchiseId,
    grossAmount: balanceAmount,
    appliedCommissionRate: rate,
    royaltyAmount: totalRoyalty,
    netAmount: balanceAmount - totalRoyalty,
    netPayable: balanceAmount - totalRoyalty,
    gatewayOrBankRef: refTxn,
    settlementStatus: 'holding_window',
    holdUntil,
    eligibleDispatchAt: holdUntil,
    notes: `75% balance collected — single ${rate}% commission (₹${totalRoyalty}) deducted on full ₹${totalAmount}`,
  });

  return { booking, ledger };
}

/**
 * Cancellation refund flow:
 * Deducts a 25% processing fee from the amount paid so far and refunds the rest.
 * Creates a DEBIT ledger entry visible to Customer, Admin, Service Supervisor & Franchise Owner.
 */
export async function recordCancellationRefund({ bookingId, reason = '', cancelledBy = null }) {
  const booking = await ServiceBooking.findById(bookingId);
  if (!booking) throw new Error('Booking not found');
  if (booking.status === 'cancelled') {
    throw new Error('Booking is already cancelled');
  }

  const paidSoFar = Math.max(
    0,
    Number(booking.advancePaid || booking.advanceAmount || 0)
  );
  const processingFee = Math.round(paidSoFar * 0.25);
  const refundAmount = paidSoFar - processingFee;

  booking.status = 'cancelled';
  booking.paymentStatus = refundAmount > 0 ? 'REFUNDED' : 'CANCELLED';
  booking.balanceDue = 0;
  await booking.save();

  const refundRef = `REF-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
  const ledger = await MasterPaymentLedger.create({
    txnCode: `TXN-REF-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    direction: 'debit',
    category: 'customer_refund',
    referenceType: 'ServiceBookings',
    referenceId: booking._id,
    referenceCode: `${booking.bookingCode} • Cancellation Refund`,
    bookingId: booking._id,
    paymentStage: 'FULL',
    userId: booking.customerId,
    userRole: 'customer',
    franchiseId: booking.franchiseId,
    grossAmount: paidSoFar,
    appliedCommissionRate: 25,
    royaltyAmount: processingFee,
    netAmount: refundAmount,
    netPayable: refundAmount,
    gatewayOrBankRef: refundRef,
    settlementStatus: 'refunded',
    dispatchedAt: new Date(),
    dispatchedBy: cancelledBy,
    notes: `Cancelled (${reason || 'Customer request'}) — 25% processing fee: ₹${processingFee}, refunded: ₹${refundAmount}`,
  });

  return { booking, ledger, paidSoFar, processingFee, refundAmount };
}
