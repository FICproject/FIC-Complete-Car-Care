import express from 'express';
import { verifyJWT, authorizeRoles, ok, fail } from '../middleware/auth.js';
import { Notification } from '../models/SupportAndAudit.js';
import { Franchise } from '../models/Franchise.js';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { InsuranceLead } from '../models/InsuranceLead.js';
import { EmergencyBooking } from '../models/EmergencyBooking.js';
import { SupervisorReport } from '../models/SupervisorReport.js';
import { User } from '../models/User.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import {
  NOTIFICATION_CATEGORIES,
  dispatchPushToTargets,
  dispatchPushToUsers,
  isPushConfigured,
  normalizeNotificationPreferences,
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
  if (!targetRole || targetRole === 'all') return true;
  if (targetRole === userRole) return true;
  if (targetRole === 'all_supervisors' && (userRole === 'service_sup' || userRole === 'insurance_sup')) return true;
  return false;
}

// GET /api/v1/notifications — Persisted role/user notices + live workflow queue alerts
router.get(
  '/',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
    try {
      const userId = getAuthUserId(req.user);
      const role = req.user.role;

      const roleFilter =
        role === 'service_sup' || role === 'insurance_sup'
          ? [role, 'all_supervisors', 'all']
          : [role, 'all'];

      const dbDocs = await Notification.find({
        $or: [{ userId: req.user._id || req.user.id }, { userId: null, targetRole: { $in: roleFilter } }],
        dismissedBy: { $nin: [userId] },
      })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean();

      const persisted = dbDocs.map((doc) => ({
        _id: String(doc._id),
        title: doc.title,
        body: doc.body,
        category: doc.category || 'notice',
        priority: doc.priority || 'normal',
        senderName: doc.senderName || ROLE_LABELS[doc.senderRole] || 'FIC Operations',
        senderRole: doc.senderRole || 'system',
        targetRole: doc.targetRole || role,
        actionPath: doc.actionPath || '',
        isRead: Boolean(doc.isRead || (Array.isArray(doc.readBy) && doc.readBy.includes(userId))),
        isSystemLive: false,
        createdAt: doc.createdAt,
      }));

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
            priority: 'high',
            senderName: 'Onboarding Queue',
            senderRole: 'system',
            targetRole: 'admin',
            actionPath: '/admin/onboarding',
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
            priority: 'urgent',
            senderName: 'Supervisor Desk',
            senderRole: 'system',
            targetRole: 'admin',
            actionPath: '/admin/dashboard',
            isRead: false,
            isSystemLive: true,
            createdAt: new Date().toISOString(),
          });
        }
      } else if (role === 'service_sup') {
        const [qcPending, openSos] = await Promise.all([
          ServiceBooking.countDocuments({ status: 'qc_pending' }).catch(() => 0),
          EmergencyBooking.countDocuments({ status: { $in: ['pending', 'open', 'dispatched'] } }).catch(() => 0),
        ]);
        if (openSos > 0) {
          liveAlerts.push({
            _id: 'live-svc-sos',
            title: `${openSos} Roadside Help Request${openSos > 1 ? 's' : ''} Active`,
            body: 'Check live breakdown tickets and confirm nearest garage dispatch.',
            category: 'alert',
            priority: 'urgent',
            senderName: 'Roadside Dispatch',
            senderRole: 'system',
            targetRole: 'service_sup',
            actionPath: '/service-sup/emergencies',
            isRead: false,
            isSystemLive: true,
            createdAt: new Date().toISOString(),
          });
        }
        if (qcPending > 0) {
          liveAlerts.push({
            _id: 'live-svc-qc',
            title: `${qcPending} Completed Job${qcPending > 1 ? 's' : ''} Waiting Photo Check`,
            body: 'Inspect workshop completion photos to approve delivery.',
            category: 'service',
            priority: 'high',
            senderName: 'Quality Queue',
            senderRole: 'system',
            targetRole: 'service_sup',
            actionPath: '/service-sup/qc',
            isRead: false,
            isSystemLive: true,
            createdAt: new Date().toISOString(),
          });
        }
      } else if (role === 'insurance_sup') {
        const openLeads = await InsuranceLead.countDocuments({ status: { $in: ['new', 'contacted', 'quoted'] } }).catch(() => 0);
        if (openLeads > 0) {
          liveAlerts.push({
            _id: 'live-ins-leads',
            title: `${openLeads} Insurance Lead${openLeads > 1 ? 's' : ''} Pending Follow-Up`,
            body: 'Call customers, share quotes, and complete policy issuance.',
            category: 'insurance',
            priority: 'high',
            senderName: 'Insurance Desk',
            senderRole: 'system',
            targetRole: 'insurance_sup',
            actionPath: '/insurance-sup/leads',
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
      const items = [...persisted, ...liveAlerts].filter((item) => {
        const cat = NOTIFICATION_CATEGORIES.includes(item.category) ? item.category : 'notice';
        return prefs.categories[cat] !== false;
      });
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
  }
);

// POST /api/v1/notifications — Send a real notification between Admin & Supervisors
router.post(
  '/',
  authorizeRoles('admin', 'service_sup', 'insurance_sup'),
  async (req, res) => {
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

      const allowedTargets = ['admin', 'service_sup', 'insurance_sup', 'all_supervisors', 'all'];
      const safeTarget = allowedTargets.includes(targetRole) ? targetRole : 'admin';
      const safePriority = ['normal', 'high', 'urgent'].includes(priority) ? priority : 'normal';
      const safeCategory = ['alert', 'approval', 'service', 'insurance', 'payout', 'notice'].includes(category)
        ? category
        : 'notice';

      const senderUid = getAuthUserId(req.user);
      const created = await Notification.create({
        targetRole: safeTarget,
        senderId: senderUid || null,
        senderName: req.user.name || ROLE_LABELS[req.user.role] || 'Supervisor',
        senderRole: req.user.role,
        category: safeCategory,
        priority: safePriority,
        title: cleanTitle,
        body: cleanBody,
        actionPath: String(actionPath || '').trim().slice(0, 160),
        isRead: false,
        readBy: senderUid ? [senderUid] : [],
      });

      const targetRoles =
        safeTarget === 'all'
          ? ['admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer']
          : safeTarget === 'all_supervisors'
          ? ['service_sup', 'insurance_sup']
          : [safeTarget];

      emitRealtimeEvent({
        event: 'notification:created',
        data: created,
        roles: targetRoles,
      });

      dispatchPushToTargets({
        targetRole: safeTarget,
        title: cleanTitle,
        body: cleanBody,
        category: safeCategory,
        priority: safePriority,
        actionPath: String(actionPath || '').trim().slice(0, 160),
        notificationId: String(created._id),
      }).catch(() => {});

      return ok(res, 'Notification sent successfully', created, 201);
    } catch (err) {
      return fail(res, err.message || 'Failed to send notification', 500);
    }
  }
);

// GET /api/v1/notifications/preferences — Fetch current user's notification category settings
router.get(
  '/preferences',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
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
  }
);

// PUT /api/v1/notifications/preferences — Update pushEnabled & per-category switches
router.put(
  '/preferences',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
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
  }
);

// POST /api/v1/notifications/device-token — Register/refresh an Android/iOS/Web FCM token
router.post(
  '/device-token',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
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
  }
);

// DELETE /api/v1/notifications/device-token — Remove a device token on logout
router.delete(
  '/device-token',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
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
  }
);

// POST /api/v1/notifications/test-push — Send a live test push notification to current user
router.post(
  '/test-push',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
    try {
      const userDoc = await User.findById(req.user._id || req.user.id)
        .select('_id role notificationPreferences pushTokens')
        .lean();
      if (!userDoc) return fail(res, 'User not found', 404);
      const created = await Notification.create({
        userId: userDoc._id,
        targetRole: req.user.role,
        senderId: userDoc._id,
        senderName: 'FIC Alert Test',
        senderRole: 'system',
        category: 'alert',
        priority: 'high',
        title: 'Push Alert Check',
        body: 'Background notifications are connected for your device.',
        isRead: false,
        readBy: [],
      });
      emitRealtimeEvent({
        event: 'notification:created',
        data: created,
        userIds: [userDoc._id],
      });
      const pushResult = await dispatchPushToUsers({
        users: [userDoc],
        title: created.title,
        body: created.body,
        category: 'alert',
        priority: 'high',
        notificationId: String(created._id),
      });
      return ok(res, 'Test notification dispatched', { notification: created, push: pushResult }, 201);
    } catch (err) {
      return fail(res, err.message || 'Failed to send test push', 500);
    }
  }
);

// PATCH /api/v1/notifications/read-all — Mark all notifications as read for current user
router.patch(
  '/read-all',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
    try {
      const userId = getAuthUserId(req.user);
      const role = req.user.role;
      const roleFilter =
        role === 'service_sup' || role === 'insurance_sup'
          ? [role, 'all_supervisors', 'all']
          : [role, 'all'];

      await Notification.updateMany(
        { $or: [{ userId: req.user._id || req.user.id }, { userId: null, targetRole: { $in: roleFilter } }] },
        { $addToSet: { readBy: userId } }
      );
      return ok(res, 'All notifications marked as read', { updated: true });
    } catch (err) {
      return fail(res, err.message || 'Failed to update notifications', 500);
    }
  }
);

// PATCH /api/v1/notifications/:id/read — Mark a single notification as read
router.patch(
  '/:id/read',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
    try {
      const { id } = req.params;
      const userId = getAuthUserId(req.user);
      if (String(id).startsWith('live-')) {
        return ok(res, 'Notification acknowledged', { _id: id, isRead: true });
      }
      const doc = await Notification.findById(id);
      if (!doc) return fail(res, 'Notification not found', 404);
      if (doc.userId && String(doc.userId) !== userId && !matchesRole(doc.targetRole, req.user.role)) {
        return fail(res, 'Access denied', 403);
      }
      if (!doc.readBy.includes(userId)) {
        doc.readBy.push(userId);
      }
      if (doc.userId && String(doc.userId) === userId) {
        doc.isRead = true;
      }
      await doc.save();
      return ok(res, 'Notification marked as read', { _id: String(doc._id), isRead: true });
    } catch (err) {
      return fail(res, err.message || 'Failed to mark notification read', 500);
    }
  }
);

// DELETE /api/v1/notifications/:id — Dismiss notification for current user
router.delete(
  '/:id',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
    try {
      const { id } = req.params;
      const userId = getAuthUserId(req.user);
      if (String(id).startsWith('live-')) {
        return ok(res, 'Notification dismissed', { _id: id, dismissed: true });
      }
      await Notification.findByIdAndUpdate(id, { $addToSet: { dismissedBy: userId } });
      return ok(res, 'Notification dismissed', { _id: id, dismissed: true });
    } catch (err) {
      return fail(res, err.message || 'Failed to dismiss notification', 500);
    }
  }
);

export default router;
