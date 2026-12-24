import express from 'express';
import mongoose from 'mongoose';
import { verifyJWT, authorizeRoles, ok, fail } from '../middleware/auth.js';
import { Notification } from '../models/SupportAndAudit.js';
import { Franchise } from '../models/Franchise.js';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { InsuranceLead } from '../models/InsuranceLead.js';
import { EmergencyBooking } from '../models/EmergencyBooking.js';
import { SupervisorReport } from '../models/SupervisorReport.js';
import { User } from '../models/User.js';
import {
  buildNotificationScopeFilter,
  countUnreadForUser,
  emitNotificationReadSync,
  notify,
  serializeNotification,
} from '../services/notificationService.js';
import {
  NOTIFICATION_CATEGORIES,
  dispatchPushToUsers,
  isPushConfigured,
  normalizeNotificationPreferences,
  verifyFcmConnection,
} from '../utils/pushService.js';

const getAuthUserId = (user) => String(user?._id || user?.id || '');

const router = express.Router();

router.use(verifyJWT);

const ROLE_LABELS = {
  admin: 'Main Admin',
  service_sup: 'Service Supervisor',
  insurance_sup: 'Insurance Supervisor',
  franchise_owner: 'Franchise Owner',
  technician: 'Technician',
  customer: 'Customer',
  system: 'System Alert',
};

function matchesRole(targetRole, userRole) {
  if (!targetRole) return false;
  if (targetRole === 'all') return true;
  if (targetRole === userRole) return true;
  if (targetRole === 'all_supervisors' && (userRole === 'service_sup' || userRole === 'insurance_sup')) return true;
  return false;
}

const ALL_ROLES = ['admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'];

// GET /api/v1/notifications — Strictly scoped user/role notices + live operational queue alerts
router.get('/', authorizeRoles(...ALL_ROLES), async (req, res) => {
  try {
    const userId = getAuthUserId(req.user);
    const role = req.user.role;
    const categoryFilter = String(req.query?.category || '').trim().toLowerCase();
    const unreadOnly = String(req.query?.unreadOnly || '') === 'true';
    const rawLimit = Number(req.query?.limit || 40);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(1, Math.floor(rawLimit)), 100) : 40;

    const query = buildNotificationScopeFilter(req.user);
    if (categoryFilter && NOTIFICATION_CATEGORIES.includes(categoryFilter)) {
      query.category = categoryFilter;
    }

    const dbDocs = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const persisted = dbDocs.map((doc) => serializeNotification(doc, userId));

    // Derive live operational queue alerts for Admin & Supervisors
    const liveAlerts = [];
    if (role === 'admin') {
      const [pendingKyc, openEsc] = await Promise.all([
        Franchise.countDocuments({ kycStatus: 'pending' }).catch(() => 0),
        SupervisorReport.countDocuments({ status: { $in: ['open', 'in_review'] } }).catch(() => 0),
      ]);
      if (pendingKyc > 0) {
        liveAlerts.push({
          _id: 'live-admin-kyc',
          title: `${pendingKyc} New Garage Approval${pendingKyc > 1 ? 's' : ''} Waiting`,
          body: 'Review uploaded KYC documents and approve partner garage access.',
          category: 'approval',
          subCategory: 'kyc_review',
          priority: 'high',
          senderName: 'Onboarding Queue',
          senderRole: 'system',
          targetRole: 'admin',
          actionPath: '/admin/onboarding',
          mobileScreen: 'dashboard',
          isRead: false,
          isSystemLive: true,
          createdAt: new Date().toISOString(),
        });
      }
      if (openEsc > 0) {
        liveAlerts.push({
          _id: 'live-admin-esc',
          title: `${openEsc} Supervisor Escalation${openEsc > 1 ? 's' : ''} Open`,
          body: 'Service or Insurance supervisors flagged items that need Admin review.',
          category: 'alert',
          subCategory: 'escalation',
          priority: 'urgent',
          senderName: 'Supervisor Desk',
          senderRole: 'system',
          targetRole: 'admin',
          actionPath: '/admin/dashboard',
          mobileScreen: 'dashboard',
          isRead: false,
          isSystemLive: true,
          createdAt: new Date().toISOString(),
        });
      }
    } else if (role === 'service_sup') {
      const openSos = await EmergencyBooking.countDocuments({
        status: { $in: ['pending', 'open', 'dispatched'] },
      }).catch(() => 0);
      if (openSos > 0) {
        liveAlerts.push({
          _id: 'live-svc-sos',
          title: `${openSos} Roadside Help Request${openSos > 1 ? 's' : ''} Active`,
          body: 'Check live breakdown tickets and confirm nearest garage dispatch.',
          category: 'alert',
          subCategory: 'emergency_sos',
          priority: 'urgent',
          senderName: 'Roadside Dispatch',
          senderRole: 'system',
          targetRole: 'service_sup',
          actionPath: '/service-sup/emergencies',
          mobileScreen: 'emergencies',
          isRead: false,
          isSystemLive: true,
          createdAt: new Date().toISOString(),
        });
      }
    } else if (role === 'insurance_sup') {
      const openLeads = await InsuranceLead.countDocuments({
        status: { $in: ['new', 'contacted', 'quoted', 'payment_completed'] },
      }).catch(() => 0);
      if (openLeads > 0) {
        liveAlerts.push({
          _id: 'live-ins-leads',
          title: `${openLeads} Insurance Lead${openLeads > 1 ? 's' : ''} Pending Follow-Up`,
          body: 'Call customers, share quotes, and complete policy issuance.',
          category: 'insurance',
          subCategory: 'lead_status',
          priority: 'high',
          senderName: 'Insurance Desk',
          senderRole: 'system',
          targetRole: 'insurance_sup',
          actionPath: '/insurance-sup/leads',
          mobileScreen: 'leads',
          isRead: false,
          isSystemLive: true,
          createdAt: new Date().toISOString(),
        });
      }
    }

    const userDoc = await User.findById(req.user._id || req.user.id)
      .select('notificationPreferences pushTokens')
      .lean()
      .catch(() => null);
    const prefs = normalizeNotificationPreferences(userDoc?.notificationPreferences);

    let items = [...liveAlerts, ...persisted].filter((item) => {
      if (item.isCritical) return true;
      const cat = NOTIFICATION_CATEGORIES.includes(item.category) ? item.category : 'notice';
      if (categoryFilter && cat !== categoryFilter) return false;
      return prefs.categories[cat] !== false;
    });

    if (unreadOnly) {
      items = items.filter((item) => !item.isRead);
    }

    const unreadCount = items.filter((item) => !item.isRead).length;
    return ok(res, 'Notifications fetched', {
      items,
      unreadCount,
      preferences: prefs,
      pushConfigured: isPushConfigured(),
      registeredDevices: Array.isArray(userDoc?.pushTokens) ? userDoc.pushTokens.length : 0,
    });
  } catch (err) {
    return fail(res, err.message || 'Could not fetch notifications', 500);
  }
});

// GET /api/v1/notifications/unread-count — Lightweight badge count endpoint
router.get('/unread-count', authorizeRoles(...ALL_ROLES), async (req, res) => {
  try {
    const unreadCount = await countUnreadForUser(req.user);
    return ok(res, 'Unread count fetched', { unreadCount });
  } catch (err) {
    return fail(res, err.message || 'Could not load unread count', 500);
  }
});

// POST /api/v1/notifications — Send a real notification between Admin & Supervisors
router.post('/', authorizeRoles('admin', 'service_sup', 'insurance_sup'), async (req, res) => {
  try {
    const {
      title = '',
      body = '',
      targetRole = 'all_supervisors',
      priority = 'normal',
      category = 'notice',
      actionPath = '',
    } = req.body || {};

    const cleanTitle = String(title).trim().slice(0, 120);
    const cleanBody = String(body).trim().slice(0, 500);
    if (cleanTitle.length < 3 || cleanBody.length < 3) {
      return fail(res, 'Please enter both a short title and a message (at least 3 characters).', 400);
    }

    const allowedBySender = {
      admin: ['admin', 'service_sup', 'insurance_sup', 'all_supervisors', 'franchise_owner', 'technician', 'customer', 'all'],
      service_sup: ['admin', 'service_sup', 'insurance_sup', 'all_supervisors', 'franchise_owner', 'technician', 'all'],
      insurance_sup: ['admin', 'service_sup', 'insurance_sup', 'all_supervisors', 'all'],
    };
    const allowedTargets = allowedBySender[req.user.role] || ['admin'];
    const safeTarget = allowedTargets.includes(targetRole) ? targetRole : 'admin';
    const safePriority = ['low', 'normal', 'high', 'urgent'].includes(priority) ? priority : 'normal';
    const safeCategory = NOTIFICATION_CATEGORIES.includes(category) ? category : 'notice';

    const result = await notify({
      roles: [safeTarget],
      eventKey: 'MANUAL_BROADCAST',
      category: safeCategory,
      subCategory: 'broadcast',
      priority: safePriority,
      title: cleanTitle,
      body: cleanBody,
      actionPath: String(actionPath || '').trim().slice(0, 160),
      mobileScreen: 'Notifications',
      sender: {
        id: getAuthUserId(req.user),
        name: req.user.name || ROLE_LABELS[req.user.role] || 'Supervisor',
        role: req.user.role,
      },
    });

    const created = result.created[0] || null;
    if (!created) {
      return fail(res, 'Failed to create notification', 500);
    }
    return ok(res, 'Notification sent successfully', serializeNotification(created), 201);
  } catch (err) {
    return fail(res, err.message || 'Failed to send notification', 500);
  }
});

// GET /api/v1/notifications/preferences
router.get('/preferences', authorizeRoles(...ALL_ROLES), async (req, res) => {
  try {
    const userDoc = await User.findById(req.user._id || req.user.id)
      .select('notificationPreferences pushTokens')
      .lean();
    return ok(res, 'Notification preferences fetched', {
      preferences: normalizeNotificationPreferences(userDoc?.notificationPreferences),
      pushConfigured: isPushConfigured(),
      registeredDevices: Array.isArray(userDoc?.pushTokens) ? userDoc.pushTokens.length : 0,
    });
  } catch (err) {
    return fail(res, err.message || 'Could not load preferences', 500);
  }
});

// PUT /api/v1/notifications/preferences
router.put('/preferences', authorizeRoles(...ALL_ROLES), async (req, res) => {
  try {
    const nextPrefs = normalizeNotificationPreferences(req.body);
    const updated = await User.findByIdAndUpdate(
      req.user._id || req.user.id,
      { $set: { notificationPreferences: nextPrefs } },
      { new: true }
    ).select('notificationPreferences pushTokens');
    return ok(res, 'Notification preferences saved', {
      preferences: normalizeNotificationPreferences(updated?.notificationPreferences),
      pushConfigured: isPushConfigured(),
      registeredDevices: Array.isArray(updated?.pushTokens) ? updated.pushTokens.length : 0,
    });
  } catch (err) {
    return fail(res, err.message || 'Could not save preferences', 500);
  }
});

// POST /api/v1/notifications/device-token
router.post('/device-token', authorizeRoles(...ALL_ROLES), async (req, res) => {
  try {
    const token = String(req.body?.token || '').trim();
    const platform = ['android', 'ios', 'web'].includes(req.body?.platform) ? req.body.platform : 'android';
    const appId = String(req.body?.appId || '').trim().slice(0, 80);
    if (token.length < 16 || token.length > 4096) {
      return fail(res, 'Invalid push device token', 400);
    }
    const userId = req.user._id || req.user.id;
    await User.updateMany(
      { _id: { $ne: userId }, 'pushTokens.token': token },
      { $pull: { pushTokens: { token } } }
    ).catch(() => {});
    await User.updateOne({ _id: userId }, { $pull: { pushTokens: { token } } });
    const updated = await User.findByIdAndUpdate(
      userId,
      {
        $push: {
          pushTokens: {
            $each: [{ token, platform, appId, updatedAt: new Date() }],
            $slice: -5,
          },
        },
      },
      { new: true }
    ).select('pushTokens');
    return ok(res, 'Device token registered', {
      registeredDevices: Array.isArray(updated?.pushTokens) ? updated.pushTokens.length : 0,
      pushConfigured: isPushConfigured(),
    });
  } catch (err) {
    return fail(res, err.message || 'Failed to register device token', 500);
  }
});

// DELETE /api/v1/notifications/device-token
router.delete('/device-token', authorizeRoles(...ALL_ROLES), async (req, res) => {
  try {
    const token = String(req.body?.token || req.query?.token || '').trim();
    if (!token) return ok(res, 'No token provided', { removed: false });
    await User.updateOne(
      { _id: req.user._id || req.user.id },
      { $pull: { pushTokens: { token } } }
    );
    return ok(res, 'Device token removed', { removed: true });
  } catch (err) {
    return fail(res, err.message || 'Failed to remove device token', 500);
  }
});

// GET /api/v1/notifications/push-status — Admin-only live FCM credential & device diagnostics (no secrets)
router.get('/push-status', authorizeRoles('admin'), async (req, res) => {
  try {
    const [diag, deviceAgg] = await Promise.all([
      verifyFcmConnection(),
      User.aggregate([
        { $match: { 'pushTokens.0': { $exists: true } } },
        { $group: { _id: '$role', users: { $sum: 1 }, tokens: { $sum: { $size: '$pushTokens' } } } },
      ]).catch(() => []),
    ]);
    const totalUsers = deviceAgg.reduce((sum, r) => sum + (r.users || 0), 0);
    const totalTokens = deviceAgg.reduce((sum, r) => sum + (r.tokens || 0), 0);
    return ok(res, diag.fcmApiReachable ? 'Firebase push verified' : (diag.error || 'Firebase push check incomplete'), {
      ...diag,
      expectedMobileProjectId: 'cccp-3fb18',
      projectMatchesMobileApps: diag.projectId ? diag.projectId === 'cccp-3fb18' : false,
      registeredDeviceUsers: totalUsers,
      registeredTokens: totalTokens,
      devicesByRole: deviceAgg.map((r) => ({ role: r._id, users: r.users, tokens: r.tokens })),
    });
  } catch (err) {
    return fail(res, err.message || 'Could not verify push status', 500);
  }
});

// POST /api/v1/notifications/test-push
router.post('/test-push', authorizeRoles(...ALL_ROLES), async (req, res) => {
  try {
    const userDoc = await User.findById(req.user._id || req.user.id)
      .select('_id role notificationPreferences pushTokens')
      .lean();
    if (!userDoc) return fail(res, 'User not found', 404);

    const result = await notify({
      userIds: [userDoc._id],
      eventKey: 'TEST_PUSH',
      category: 'alert',
      subCategory: 'security',
      priority: 'high',
      isCritical: true,
      title: 'Notification Check',
      body: 'Real-time and background notifications are connected for your account.',
      mobileScreen: 'Notifications',
      sender: { id: userDoc._id, name: 'FIC Alert Test', role: 'system' },
      sendPush: false,
    });

    const created = result.created[0] || null;
    const pushResult = await dispatchPushToUsers({
      users: [userDoc],
      title: 'Notification Check',
      body: 'Real-time and background notifications are connected for your account.',
      category: 'alert',
      subCategory: 'security',
      priority: 'high',
      isCritical: true,
      mobileScreen: 'Notifications',
      eventKey: 'TEST_PUSH',
      notificationId: created ? String(created._id) : '',
    });

    return ok(
      res,
      'Test notification dispatched',
      {
        notification: created ? serializeNotification(created, userDoc._id) : null,
        pushConfigured: isPushConfigured(),
        registeredDevices: Array.isArray(userDoc?.pushTokens) ? userDoc.pushTokens.length : 0,
        pushResult,
      },
      201
    );
  } catch (err) {
    return fail(res, err.message || 'Failed to send test push', 500);
  }
});

// PATCH /api/v1/notifications/read-all
router.patch('/read-all', authorizeRoles(...ALL_ROLES), async (req, res) => {
  try {
    const userId = getAuthUserId(req.user);
    const scope = buildNotificationScopeFilter(req.user);
    await Notification.updateMany(scope, { $addToSet: { readBy: userId } });
    await Notification.updateMany({ userId: req.user._id || req.user.id }, { $set: { isRead: true } });
    emitNotificationReadSync(userId, { action: 'read_all', unreadCount: 0 });
    return ok(res, 'All notifications marked as read', { updated: true, unreadCount: 0 });
  } catch (err) {
    return fail(res, err.message || 'Failed to update notifications', 500);
  }
});

// PATCH /api/v1/notifications/:id/read
router.patch('/:id/read', authorizeRoles(...ALL_ROLES), async (req, res) => {
  try {
    const { id } = req.params;
    const userId = getAuthUserId(req.user);
    if (String(id).startsWith('live-')) {
      return ok(res, 'Notification acknowledged', { _id: id, isRead: true });
    }
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail(res, 'Invalid notification ID', 400);
    }
    const doc = await Notification.findById(id);
    if (!doc) return fail(res, 'Notification not found', 404);
    const isOwner = doc.userId && String(doc.userId) === userId;
    const isBroadcastForRole = !doc.userId && matchesRole(doc.targetRole, req.user.role);
    if (!isOwner && !isBroadcastForRole) {
      return fail(res, 'Access denied', 403);
    }
    if (!doc.readBy.includes(userId)) {
      doc.readBy.push(userId);
    }
    if (isOwner) {
      doc.isRead = true;
    }
    await doc.save();
    const unreadCount = await countUnreadForUser(req.user);
    emitNotificationReadSync(userId, {
      _id: String(doc._id),
      notificationId: String(doc._id),
      action: 'read',
      isRead: true,
      unreadCount,
    });
    return ok(res, 'Notification marked as read', { _id: String(doc._id), isRead: true, unreadCount });
  } catch (err) {
    return fail(res, err.message || 'Failed to mark notification read', 500);
  }
});

// DELETE /api/v1/notifications/:id
router.delete('/:id', authorizeRoles(...ALL_ROLES), async (req, res) => {
  try {
    const { id } = req.params;
    const userId = getAuthUserId(req.user);
    if (String(id).startsWith('live-')) {
      return ok(res, 'Notification dismissed', { _id: id, dismissed: true });
    }
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail(res, 'Invalid notification ID', 400);
    }
    const doc = await Notification.findById(id);
    if (!doc) return fail(res, 'Notification not found', 404);
    const isOwner = doc.userId && String(doc.userId) === userId;
    const isBroadcastForRole = !doc.userId && matchesRole(doc.targetRole, req.user.role);
    if (!isOwner && !isBroadcastForRole) {
      return fail(res, 'Access denied', 403);
    }
    await Notification.findByIdAndUpdate(id, { $addToSet: { dismissedBy: userId } });
    const unreadCount = await countUnreadForUser(req.user);
    emitNotificationReadSync(userId, {
      _id: String(doc._id),
      notificationId: String(doc._id),
      action: 'dismiss',
      dismissed: true,
      unreadCount,
    });
    return ok(res, 'Notification dismissed', { _id: id, dismissed: true, unreadCount });
  } catch (err) {
    return fail(res, err.message || 'Failed to dismiss notification', 500);
  }
});

export default router;
