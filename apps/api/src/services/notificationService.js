import mongoose from 'mongoose';
import { Notification } from '../models/SupportAndAudit.js';
import { User } from '../models/User.js';
import { emitRealtimeEvent } from './realtime.js';
import {
  NOTIFICATION_CATEGORIES,
  dispatchPushToTargets,
  dispatchPushToUsers,
} from '../utils/pushService.js';

const ALL_ROLES = [
  'admin',
  'service_sup',
  'insurance_sup',
  'franchise_owner',
  'technician',
  'customer',
];

const VALID_PRIORITIES = new Set(['low', 'normal', 'high', 'urgent']);

function normalizeCategory(raw) {
  const c = String(raw || '').toLowerCase();
  if (NOTIFICATION_CATEGORIES.includes(c)) return c;
  if (c === 'emergency' || c === 'security' || c === 'sla') return 'alert';
  if (c === 'kyc' || c === 'estimate' || c === 'qc') return 'approval';
  if (c === 'booking' || c === 'booking_update' || c === 'order_update' || c === 'job' || c === 'membership' || c === 'store') return 'service';
  if (c === 'payment' || c === 'reward' || c === 'settlement') return 'payout';
  if (c === 'report' || c === 'system') return 'notice';
  return 'notice';
}

function toIdString(value) {
  if (!value) return '';
  if (typeof value === 'object') {
    if (value._id) return String(value._id);
    if (value.id) return String(value.id);
    return '';
  }
  return String(value);
}

/**
 * Build a strict MongoDB filter so user-specific notifications never leak to other users or roles.
 */
export function buildNotificationScopeFilter(user) {
  const userIdStr = toIdString(user);
  const role = String(user?.role || '');
  const roleFilter =
    role === 'service_sup' || role === 'insurance_sup'
      ? [role, 'all_supervisors', 'all']
      : [role, 'all'];

  const orClauses = [{ userId: null, targetRole: { $in: roleFilter } }];
  if (userIdStr && mongoose.Types.ObjectId.isValid(userIdStr)) {
    orClauses.unshift({ userId: new mongoose.Types.ObjectId(userIdStr) });
  } else if (userIdStr) {
    orClauses.unshift({ userId: userIdStr });
  }

  return {
    $or: orClauses,
    dismissedBy: { $nin: [userIdStr] },
  };
}

export async function countUnreadForUser(user) {
  const userIdStr = toIdString(user);
  if (!userIdStr) return 0;
  try {
    const scope = buildNotificationScopeFilter(user);
    return await Notification.countDocuments({
      ...scope,
      isRead: { $ne: true },
      readBy: { $nin: [userIdStr] },
    });
  } catch {
    return 0;
  }
}

export function serializeNotification(doc, viewerUserId = '') {
  const readBy = Array.isArray(doc.readBy) ? doc.readBy : [];
  return {
    _id: String(doc._id),
    userId: doc.userId ? String(doc.userId) : null,
    targetRole: doc.targetRole || null,
    franchiseId: doc.franchiseId ? String(doc.franchiseId) : null,
    title: doc.title,
    body: doc.body,
    category: doc.category || 'notice',
    subCategory: doc.subCategory || '',
    priority: doc.priority || 'normal',
    isCritical: Boolean(doc.isCritical),
    eventKey: doc.eventKey || '',
    entityType: doc.entityType || '',
    entityId: doc.entityId || '',
    senderName: doc.senderName || 'FIC Operations',
    senderRole: doc.senderRole || 'system',
    actionPath: doc.actionPath || '',
    mobileScreen: doc.mobileScreen || '',
    metadata: doc.metadata || {},
    isRead: Boolean(doc.isRead || (viewerUserId && readBy.includes(String(viewerUserId)))),
    isSystemLive: false,
    createdAt: doc.createdAt,
  };
}

/**
 * Centralized notification dispatcher.
 * - Persists user-scoped (targetRole: null) and role-broadcast (userId: null) notifications cleanly
 * - Supports deduplication within a configurable window
 * - Emits live WebSocket `notification:created`
 * - Dispatches FCM push asynchronously (never blocks HTTP responses)
 */
export async function notify({
  userId = null,
  userIds = [],
  targetRole = '',
  roles = [],
  franchiseId = null,
  eventKey = '',
  category = 'notice',
  subCategory = '',
  priority = 'normal',
  isCritical = false,
  title = '',
  body = '',
  link = '',
  actionPath = '',
  mobileScreen = '',
  entityType = '',
  entityId = '',
  dedupeKey = '',
  dedupeWindowMs = 60 * 1000,
  metadata = {},
  sender = null,
  sendPush = true,
  excludeUserIds = [],
} = {}) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return { skipped: true, reason: 'db_not_connected', created: [] };
    }

    const cleanTitle = String(title || '').trim().slice(0, 140);
    const cleanBody = String(body || '').trim().slice(0, 600);
    if (!cleanTitle || !cleanBody) {
      return { skipped: true, reason: 'missing_title_or_body', created: [] };
    }

    const safeCategory = normalizeCategory(category);
    const safePriority = VALID_PRIORITIES.has(priority) ? priority : 'normal';
    const cleanDedupeKey = String(dedupeKey || '').trim();
    const excludeSet = new Set(
      (Array.isArray(excludeUserIds) ? excludeUserIds : [excludeUserIds])
        .map(toIdString)
        .filter(Boolean)
    );

    if (cleanDedupeKey && dedupeWindowMs > 0) {
      const since = new Date(Date.now() - dedupeWindowMs);
      const exists = await Notification.exists({
        dedupeKey: cleanDedupeKey,
        createdAt: { $gte: since },
      }).catch(() => null);
      if (exists) {
        return { skipped: true, reason: 'deduped', created: [] };
      }
    }

    const senderId = toIdString(sender?.id || sender?._id) || null;
    const senderName = String(sender?.name || 'FIC Operations').slice(0, 80);
    const senderRole = String(sender?.role || 'system');
    const cleanFranchiseId =
      franchiseId && mongoose.Types.ObjectId.isValid(toIdString(franchiseId))
        ? new mongoose.Types.ObjectId(toIdString(franchiseId))
        : null;

    const baseFields = {
      franchiseId: cleanFranchiseId,
      senderId: senderId && mongoose.Types.ObjectId.isValid(senderId) ? senderId : null,
      senderName,
      senderRole,
      category: safeCategory,
      subCategory: String(subCategory || '').trim().slice(0, 60),
      priority: safePriority,
      isCritical: Boolean(isCritical),
      eventKey: String(eventKey || '').trim().slice(0, 60),
      dedupeKey: cleanDedupeKey,
      entityType: String(entityType || '').trim().slice(0, 40),
      entityId: String(entityId || '').trim().slice(0, 80),
      title: cleanTitle,
      body: cleanBody,
      actionPath: String(actionPath || link || '').trim().slice(0, 180),
      mobileScreen: String(mobileScreen || '').trim().slice(0, 80),
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
      isRead: false,
      readBy: [],
      dismissedBy: [],
    };

    const rawUserIds = [
      ...(Array.isArray(userIds) ? userIds : [userIds]),
      ...(userId ? [userId] : []),
    ];
    const uniqueUserIds = Array.from(
      new Set(
        rawUserIds
          .map(toIdString)
          .filter((id) => id && !excludeSet.has(id) && mongoose.Types.ObjectId.isValid(id))
      )
    );

    const rawRoles = [
      ...(Array.isArray(roles) ? roles : [roles]),
      ...(targetRole ? [targetRole] : []),
    ];
    const uniqueRoles = Array.from(
      new Set(
        rawRoles
          .map((r) => String(r || '').trim())
          .filter(Boolean)
      )
    );

    const createdDocs = [];

    if (uniqueUserIds.length > 0) {
      for (const uid of uniqueUserIds) {
        const doc = await Notification.create({
          ...baseFields,
          userId: new mongoose.Types.ObjectId(uid),
          targetRole: null,
        }).catch(() => null);
        if (doc) {
          createdDocs.push(doc);
          emitRealtimeEvent({
            event: 'notification:created',
            data: serializeNotification(doc, uid),
            userIds: [uid],
          });
        }
      }

      if (sendPush && createdDocs.length > 0) {
        const docIdByUserId = new Map(createdDocs.map((d) => [String(d.userId), String(d._id)]));
        User.find({ _id: { $in: uniqueUserIds }, isActive: { $ne: false } })
          .select('_id role notificationPreferences pushTokens')
          .lean()
          .then((users) =>
            Promise.allSettled(
              users.map((user) =>
                dispatchPushToUsers({
                  users: [user],
                  title: cleanTitle,
                  body: cleanBody,
                  category: safeCategory,
                  subCategory: baseFields.subCategory,
                  priority: safePriority,
                  isCritical: baseFields.isCritical,
                  actionPath: baseFields.actionPath,
                  mobileScreen: baseFields.mobileScreen,
                  eventKey: baseFields.eventKey,
                  entityType: baseFields.entityType,
                  entityId: baseFields.entityId,
                  notificationId: docIdByUserId.get(String(user._id)) || '',
                })
              )
            )
          )
          .catch(() => {});
      }
    }

    if (uniqueRoles.length > 0) {
      for (const targetRole of uniqueRoles) {
        const doc = await Notification.create({
          ...baseFields,
          userId: null,
          targetRole,
          readBy: senderId && targetRole !== 'all' ? [senderId] : [],
        }).catch(() => null);
        if (doc) {
          createdDocs.push(doc);
          const wsRoles =
            targetRole === 'all'
              ? ALL_ROLES
              : targetRole === 'all_supervisors'
              ? ['service_sup', 'insurance_sup']
              : [targetRole];
          emitRealtimeEvent({
            event: 'notification:created',
            data: serializeNotification(doc),
            roles: wsRoles,
          });
          if (sendPush) {
            dispatchPushToTargets({
              targetRole,
              title: cleanTitle,
              body: cleanBody,
              category: safeCategory,
              subCategory: baseFields.subCategory,
              priority: safePriority,
              isCritical: baseFields.isCritical,
              actionPath: baseFields.actionPath,
              mobileScreen: baseFields.mobileScreen,
              eventKey: baseFields.eventKey,
              entityType: baseFields.entityType,
              entityId: baseFields.entityId,
              notificationId: String(doc._id),
            }).catch(() => {});
          }
        }
      }
    }

    return { skipped: false, created: createdDocs };
  } catch (err) {
    console.warn('[notify] error:', err?.message || err);
    return { skipped: true, reason: 'error', created: [] };
  }
}

export function emitNotificationReadSync(userId, payload = {}) {
  const uid = toIdString(userId);
  if (!uid) return;
  emitRealtimeEvent({
    event: 'notification:updated',
    data: payload,
    userIds: [uid],
  });
}
