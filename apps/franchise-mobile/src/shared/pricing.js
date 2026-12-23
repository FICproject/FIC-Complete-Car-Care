// AUTO-GENERATED from packages/shared-core — do not edit directly.
// Run `npm run sync:shared` from the repository root after changing shared-core.

/**
 * Shared pricing, payment breakdown, and slot-merging logic for FIC CCCP.
 */
import {
  BOOKING_TAX_RATE,
  BOOKING_ADVANCE_RATE,
  MIN_ADVANCE_AMOUNT,
  DEFAULT_TIME_SLOTS,
} from './constants.js';

export function computeAdvanceAmount(totalAmount) {
  const total = Math.max(0, Math.round(Number(totalAmount || 0)));
  if (total === 0) return 0;
  return Math.min(total, Math.max(MIN_ADVANCE_AMOUNT, Math.round(total * BOOKING_ADVANCE_RATE)));
}

export function computeBookingPricing(services = [], options = {}) {
  const taxRate = options.taxRate ?? BOOKING_TAX_RATE;
  const includeGst = options.includeGst === true;
  const list = Array.isArray(services) ? services : [];
  const subtotal = Math.round(
    list.reduce((sum, item) => sum + Number(item?.price || item?.basePrice || 0), 0)
  );
  const discount = Math.max(0, Math.round(Number(options.discount || 0)));
  const taxable = Math.max(0, subtotal - discount);
  const taxes = includeGst ? Math.round(taxable * taxRate) : 0;
  const total = taxable + taxes;
  const advanceAmount = computeAdvanceAmount(total);
  const balanceDue = Math.max(0, total - advanceAmount);

  return {
    subtotal,
    discount,
    taxes,
    total,
    advanceAmount,
    balanceDue,
  };
}

export function computePaymentBreakdown(booking = {}) {
  const totalAmount = Math.round(Number(booking.totalAmount || booking.amount || booking.price || 0));
  const taxes = Math.round(Number(booking.gstAmount ?? booking.taxes ?? 0));
  const discount = Math.round(Number(booking.discount || 0));
  const subtotal = Math.round(
    Number(booking.charges ?? booking.subtotal ?? Math.max(0, totalAmount - taxes + discount))
  );
  const advancePaid = Math.round(
    Number(booking.advancePaid ?? (booking.paymentStatus === 'Paid' || booking.paymentStatus === 'Fully Paid' ? totalAmount : 0))
  );
  const balanceDue = Math.max(
    0,
    Math.round(Number(booking.balanceDue ?? totalAmount - advancePaid))
  );
  const paidSoFar = Math.max(0, totalAmount - balanceDue);

  return {
    subtotal,
    discount,
    taxes,
    totalAmount,
    advancePaid,
    balanceDue,
    paidSoFar,
    isFullyPaid: totalAmount > 0 && balanceDue === 0,
  };
}

export function mergeTimeSlots(apiSlots) {
  if (!Array.isArray(apiSlots) || apiSlots.length === 0) {
    return DEFAULT_TIME_SLOTS.map((s) => ({ ...s }));
  }
  const seen = new Set();
  const merged = [];
  for (const s of apiSlots) {
    const label = String(s?.time || s || '').trim();
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    merged.push({
      time: label,
      available: typeof s === 'object' ? s.available !== false : true,
    });
  }
  for (const def of DEFAULT_TIME_SLOTS) {
    if (!seen.has(def.time.toLowerCase())) {
      merged.push({ ...def });
    }
  }
  return merged;
}
