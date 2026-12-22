import express from 'express';
import { verifyJWT, authorizeRoles, ok, fail } from '../middleware/auth.js';
import { Notification } from '../models/SupportAndAudit.js';
import { Franchise } from '../models/Franchise.js';
import { ServiceBooking } from '../models/ServiceBooking.js';
import { InsuranceLead } from '../models/InsuranceLead.js';
import { EmergencyBooking } from '../models/EmergencyBooking.js';
import { SupervisorReport } from '../models/SupervisorReport.js';
import { User } from '../models/User.js';
import {
  NOTIFICATION_CATEGORIES,
  dispatchPushToTargets,
  dispatchPushToUsers,
  isPushConfigured,
  normalizeNotificationPreferences,
} from '../utils/pushService.js';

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
      const userId = String(req.user.id || '');
      const role = req.user.role;
      const includeAll = req.query?.includeAll === 'true';

      const currentUser = await User.findById(req.user.id)
        .select('notificationPreferences pushTokens')
        .lean()
        .catch(() => null);
      const preferences = normalizeNotificationPreferences(currentUser?.notificationPreferences);
      const registeredDeviceCount = Array.isArray(currentUser?.pushTokens) ? currentUser.pushTokens.length : 0;

      const roleFilter =
        role === 'service_sup' || role === 'insurance_sup'
          ? [role, 'all_supervisors', 'all']
          : [role, 'all'];

      const dbDocs = await Notification.find({
        $or: [{ userId: req.user.id }, { targetRole: { $in: roleFilter } }],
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

      const allItems = [...persisted, ...liveAlerts];
      const items = includeAll
        ? allItems
        : allItems.filter((item) => {
            const cat = NOTIFICATION_CATEGORIES.includes(item.category) ? item.category : 'notice';
            return preferences.categories[cat] !== false;
          });
      const unreadCount = items.filter((item) => !item.isRead).length;
      return ok(res, 'Notifications fetched', {
        items,
        unreadCount,
        totalCount: allItems.length,
        preferences,
        pushConfigured: isPushConfigured(),
        registeredDeviceCount,
        backendSource: 'live_api',
      });
    } catch (err) {
      return fail(res, err.message || 'Could not fetch notifications', 500);
    }
  }
);

// GET /api/v1/notifications/preferences — Load user notification category & push toggles
router.get(
  '/preferences',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
    try {
      const user = await User.findById(req.user.id)
        .select('notificationPreferences pushTokens')
        .lean();
      const preferences = normalizeNotificationPreferences(user?.notificationPreferences);
      return ok(res, 'Notification preferences fetched', {
        preferences,
        pushConfigured: isPushConfigured(),
        registeredDeviceCount: Array.isArray(user?.pushTokens) ? user.pushTokens.length : 0,
        categories: NOTIFICATION_CATEGORIES,
      });
    } catch (err) {
      return fail(res, err.message || 'Failed to load notification preferences', 500);
    }
  }
);

// PATCH /api/v1/notifications/preferences — Save user notification category & push toggles
router.patch(
  '/preferences',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
    try {
      const existingUser = await User.findById(req.user.id).select('notificationPreferences pushTokens');
      if (!existingUser) return fail(res, 'User not found', 404);

      const current = normalizeNotificationPreferences(existingUser.notificationPreferences);
      const body = req.body || {};

      if (typeof body.pushEnabled === 'boolean') {
        current.pushEnabled = body.pushEnabled;
      }
      if (body.categories && typeof body.categories === 'object') {
        for (const cat of NOTIFICATION_CATEGORIES) {
          if (typeof body.categories[cat] === 'boolean') {
            current.categories[cat] = body.categories[cat];
          }
        }
      }

      existingUser.notificationPreferences = current;
      await existingUser.save();

      return ok(res, 'Notification preferences saved', {
        preferences: current,
        pushConfigured: isPushConfigured(),
        registeredDeviceCount: Array.isArray(existingUser.pushTokens) ? existingUser.pushTokens.length : 0,
      });
    } catch (err) {
      return fail(res, err.message || 'Failed to save notification preferences', 500);
    }
  }
);

// POST /api/v1/notifications/device-token — Register FCM device token for push delivery
router.post(
  '/device-token',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
    try {
      const rawToken = req.body?.token;
      const platform = ['android', 'ios', 'web'].includes(req.body?.platform) ? req.body.platform : 'android';
      const app = ['service_sup', 'insurance_sup', 'franchise', 'customer'].includes(req.body?.app)
        ? req.body.app
        : req.user.role === 'insurance_sup'
        ? 'insurance_sup'
        : 'service_sup';

      if (typeof rawToken !== 'string' || rawToken.trim().length < 10 || rawToken.trim().length > 4096) {
        return fail(res, 'A valid device push token is required.', 400);
      }
      const cleanToken = rawToken.trim();

      const user = await User.findById(req.user.id).select('pushTokens');
      if (!user) return fail(res, 'User not found', 404);

      const filtered = (Array.isArray(user.pushTokens) ? user.pushTokens : []).filter(
        (entry) => entry?.token !== cleanToken
      );
      filtered.unshift({ token: cleanToken, platform, app, updatedAt: new Date() });
      user.pushTokens = filtered.slice(0, 5);
      await user.save();

      return ok(res, 'Push device registered', {
        registeredDeviceCount: user.pushTokens.length,
        pushConfigured: isPushConfigured(),
      });
    } catch (err) {
      return fail(res, err.message || 'Failed to register push device', 500);
    }
  }
);

// DELETE /api/v1/notifications/device-token — Unregister FCM device token on sign-out
router.delete(
  '/device-token',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
    try {
      const rawToken = req.body?.token;
      if (typeof rawToken === 'string' && rawToken.trim()) {
        await User.updateOne(
          { _id: req.user.id },
          { $pull: { pushTokens: { token: rawToken.trim() } } }
        );
      }
      return ok(res, 'Push device removed', { removed: true });
    } catch (err) {
      return fail(res, err.message || 'Failed to remove push device', 500);
    }
  }
);

// POST /api/v1/notifications/test-push — Send a test notification to the signed-in supervisor
router.post(
  '/test-push',
  authorizeRoles('admin', 'service_sup', 'insurance_sup'),
  async (req, res) => {
    try {
      const category = NOTIFICATION_CATEGORIES.includes(req.body?.category) ? req.body.category : 'notice';
      const roleLabel = ROLE_LABELS[req.user.role] || 'Supervisor';
      const title = 'FIC Test Notification';
      const body = `Backend notification check for ${roleLabel} at ${new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })}.`;

      const created = await Notification.create({
        userId: req.user.id,
        targetRole: req.user.role,
        senderId: req.user.id,
        senderName: 'FIC System Check',
        senderRole: 'system',
        category,
        priority: 'normal',
        title,
        body,
        actionPath: '',
        isRead: false,
        readBy: [],
      });

      const user = await User.findById(req.user.id)
        .select('_id role notificationPreferences pushTokens')
        .lean();
      const pushResult = await dispatchPushToUsers({
        users: user ? [user] : [],
        title,
        body,
        category,
        priority: 'normal',
        notificationId: String(created._id),
      });

      const message = !pushResult.configured
        ? 'In-app backend notification created. Add FIREBASE_SERVICE_ACCOUNT_JSON on server and google-services.json in Android app for OS push tray delivery.'
        : pushResult.sent > 0
        ? 'Test notification saved and push sent to your registered device.'
        : 'In-app backend notification created. No active push token registered or category is muted.';

      return ok(res, message, { notification: created, pushResult, pushConfigured: isPushConfigured() }, 201);
    } catch (err) {
      return fail(res, err.message || 'Failed to send test notification', 500);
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
      const safeCategory = NOTIFICATION_CATEGORIES.includes(category) ? category : 'notice';

      const created = await Notification.create({
        targetRole: safeTarget,
        senderId: req.user.id,
        senderName: req.user.name || ROLE_LABELS[req.user.role] || 'Supervisor',
        senderRole: req.user.role,
        category: safeCategory,
        priority: safePriority,
        title: cleanTitle,
        body: cleanBody,
        actionPath: String(actionPath || '').trim().slice(0, 160),
        isRead: false,
        readBy: [String(req.user.id)],
      });

      // Fire-and-forget push notification dispatch to eligible registered devices
      void dispatchPushToTargets({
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

// PATCH /api/v1/notifications/read-all — Mark all notifications as read for current user
router.patch(
  '/read-all',
  authorizeRoles('admin', 'service_sup', 'insurance_sup', 'franchise_owner', 'technician', 'customer'),
  async (req, res) => {
    try {
      const userId = String(req.user.id || '');
      const role = req.user.role;
      const roleFilter =
        role === 'service_sup' || role === 'insurance_sup'
          ? [role, 'all_supervisors', 'all']
          : [role, 'all'];

      await Notification.updateMany(
        { $or: [{ userId: req.user.id }, { targetRole: { $in: roleFilter } }] },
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
      const userId = String(req.user.id || '');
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
      const userId = String(req.user.id || '');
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
