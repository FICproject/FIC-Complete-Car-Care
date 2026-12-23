import mongoose from 'mongoose';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { InsuranceLead } from '../models/InsuranceLead.js';
import { Franchise } from '../models/Franchise.js';
import Inventory from '../models/Inventory.js';
import { notify } from './notificationService.js';

let schedulerHandle = null;

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

async function runReminderTick() {
  if (mongoose.connection.readyState !== 1) return;
  const dateKey = todayKey();
  const now = new Date();

  try {
    // 1. SLA risk alerts (bookings within 30 mins of slaDeadline)
    const soon = new Date(now.getTime() + 30 * 60 * 1000);
    const atRiskBookings = await ServiceBooking.find({
      status: { $in: ['booked', 'confirmed', 'assigned', 'accepted', 'in_progress'] },
      slaDeadline: { $lte: soon, $gte: new Date(now.getTime() - 2 * 60 * 60 * 1000) },
    })
      .populate('franchiseId', 'ownerId garageName')
      .limit(20)
      .lean()
      .catch(() => []);

    for (const bk of atRiskBookings) {
      const code = bk.bookingCode || String(bk._id);
      const garage = bk.franchiseId?.garageName || 'Service Center';
      await notify({
        roles: ['service_sup'],
        eventKey: 'SS_SLA_WARNING',
        category: 'alert',
        subCategory: 'sla_breach',
        priority: 'urgent',
        isCritical: true,
        title: `SLA Deadline Risk (${code})`,
        body: `Booking at ${garage} is approaching or past its SLA deadline.`,
        actionPath: '/service-sup/bookings',
        mobileScreen: 'bookings',
        entityType: 'booking',
        entityId: String(bk._id),
        dedupeKey: `sla:${bk._id}:${dateKey}`,
        dedupeWindowMs: 6 * 60 * 60 * 1000,
      });
      if (bk.franchiseId?.ownerId) {
        await notify({
          userIds: [bk.franchiseId.ownerId],
          franchiseId: bk.franchiseId._id,
          eventKey: 'FR_SLA_WARNING',
          category: 'alert',
          subCategory: 'sla_breach',
          priority: 'urgent',
          isCritical: true,
          title: `SLA Deadline Risk (${code})`,
          body: `Please expedite job ${code} to meet the scheduled delivery window.`,
          actionPath: '/bookings',
          mobileScreen: 'Bookings',
          entityType: 'booking',
          entityId: String(bk._id),
          dedupeKey: `sla_fr:${bk._id}:${dateKey}`,
          dedupeWindowMs: 6 * 60 * 60 * 1000,
        });
      }
    }

    // 2. Daily morning checks (around 09:00 IST / 03:30 UTC) — safe once/day via dedupeKey
    const istHour = Number(
      new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(now)
    );

    if (istHour >= 9 && istHour < 11) {
      // Expiring insurance policies (within 30 days)
      const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const todayStr = now.toISOString().slice(0, 10);
      const expiringLeads = await InsuranceLead.find({
        status: 'policy_issued',
        nextExpiryDate: { $gte: todayStr, $lte: in30Days },
      })
        .select('_id customerId vehicleRegNo nextExpiryDate')
        .limit(50)
        .lean()
        .catch(() => []);

      for (const lead of expiringLeads) {
        if (!lead.customerId) continue;
        await notify({
          userIds: [lead.customerId],
          eventKey: 'CUST_REM_INS_EXPIRY',
          category: 'insurance',
          subCategory: 'renewal_reminder',
          priority: 'normal',
          title: `Insurance Expiring Soon (${lead.vehicleRegNo})`,
          body: `Your policy expires on ${lead.nextExpiryDate}. Renew early to protect your NCB.`,
          actionPath: '/insurance',
          mobileScreen: 'InsuranceDetails',
          entityType: 'insurance',
          entityId: String(lead._id),
          dedupeKey: `ins_exp:${lead._id}:${dateKey}`,
          dedupeWindowMs: 24 * 60 * 60 * 1000,
        });
      }

      if (expiringLeads.length > 0) {
        await notify({
          roles: ['insurance_sup'],
          eventKey: 'IS_EXPIRING_REMINDER',
          category: 'insurance',
          subCategory: 'renewal_reminder',
          priority: 'normal',
          title: `Renewals Due Soon (${expiringLeads.length} Policies)`,
          body: `${expiringLeads.length} issued policies expire within the next 30 days.`,
          actionPath: '/insurance-sup/leads',
          mobileScreen: 'leads',
          entityType: 'insurance',
          dedupeKey: `ins_sup_exp:${dateKey}`,
          dedupeWindowMs: 24 * 60 * 60 * 1000,
        });
      }

      // Low inventory summary per franchise
      const lowItems = await Inventory.find({
        $expr: { $lte: ['$quantity', { $ifNull: ['$minStock', 5] }] },
      })
        .select('franchiseId productName quantity minStock')
        .lean()
        .catch(() => []);

      const byFranchise = new Map();
      for (const it of lowItems) {
        const fid = String(it.franchiseId || '');
        if (!fid) continue;
        byFranchise.set(fid, (byFranchise.get(fid) || 0) + 1);
      }

      for (const [fid, count] of byFranchise.entries()) {
        const fr = await Franchise.findById(fid).select('ownerId garageName').lean().catch(() => null);
        if (!fr?.ownerId) continue;
        await notify({
          userIds: [fr.ownerId],
          franchiseId: fr._id,
          eventKey: 'FR_REM_INVENTORY',
          category: 'alert',
          subCategory: 'low_stock',
          priority: 'high',
          title: `Low Stock Alert (${count} Item${count > 1 ? 's' : ''})`,
          body: `${count} inventory item${count > 1 ? 's' : ''} at ${fr.garageName} need restocking.`,
          actionPath: '/inventory',
          mobileScreen: 'CenterInventory',
          entityType: 'inventory',
          dedupeKey: `low_stock:${fid}:${dateKey}`,
          dedupeWindowMs: 24 * 60 * 60 * 1000,
        });
      }
    }

    // 3. Evening pending queue reminders (18:00 - 20:00 IST)
    if (istHour >= 18 && istHour < 20) {
      const [qcCount, kycCount] = await Promise.all([
        ServiceBooking.countDocuments({ status: 'qc_pending' }).catch(() => 0),
        Franchise.countDocuments({ kycStatus: 'pending' }).catch(() => 0),
      ]);
      if (qcCount > 0) {
        await notify({
          roles: ['service_sup'],
          eventKey: 'SS_REM_PENDING_QC',
          category: 'approval',
          subCategory: 'qc_review',
          priority: 'high',
          title: `Pending QC Reviews (${qcCount})`,
          body: `${qcCount} completed job${qcCount > 1 ? 's are' : ' is'} waiting for photo inspection.`,
          actionPath: '/service-sup/qc',
          mobileScreen: 'qc',
          entityType: 'booking',
          dedupeKey: `rem_qc:${dateKey}`,
          dedupeWindowMs: 24 * 60 * 60 * 1000,
        });
      }
      if (kycCount > 0) {
        await notify({
          roles: ['admin'],
          eventKey: 'ADM_REM_PENDING_KYC',
          category: 'approval',
          subCategory: 'kyc_review',
          priority: 'high',
          title: `Pending KYC Approvals (${kycCount})`,
          body: `${kycCount} franchise application${kycCount > 1 ? 's are' : ' is'} waiting for review.`,
          actionPath: '/admin/onboarding',
          entityType: 'franchise',
          dedupeKey: `rem_kyc:${dateKey}`,
          dedupeWindowMs: 24 * 60 * 60 * 1000,
        });
      }
    }
  } catch (err) {
    console.warn('[notificationScheduler] tick error:', err?.message || err);
  }
}

export function startNotificationScheduler() {
  if (process.env.ENABLE_NOTIFICATION_SCHEDULER !== 'true') {
    return;
  }
  if (schedulerHandle) return;
  schedulerHandle = setInterval(() => {
    runReminderTick().catch(() => {});
  }, 15 * 60 * 1000);
  if (typeof schedulerHandle.unref === 'function') {
    schedulerHandle.unref();
  }
  // Initial warm tick 10s after DB connects
  setTimeout(() => {
    runReminderTick().catch(() => {});
  }, 10 * 1000);
  console.log('[NotificationScheduler] Active (15 min interval)');
}
