import express from 'express';
import { verifyJWT, authorizeRoles, ok, fail } from '../middleware/auth.js';
import { ChatThread, ChatMessage } from '../models/SupportChat.js';
import { User } from '../models/User.js';
import { emitRealtimeEvent } from '../services/realtime.js';
import { dispatchPushToUsers } from '../utils/pushService.js';

const router = express.Router();

router.use(verifyJWT);

function mapSenderRole(userRole) {
  if (userRole === 'admin') return 'main_admin';
  if (userRole === 'service_sup') return 'service_supervisor';
  return 'customer';
}

// GET /api/support-chat/thread/:customerId — Fetch or auto-create active chat thread + messages
router.get('/thread/:customerId', async (req, res) => {
  try {
    const customerId = req.params.customerId === 'me' ? req.user._id : req.params.customerId;
    if (req.user.role === 'customer' && String(customerId) !== String(req.user._id)) {
      return fail(res, 'Forbidden', 403);
    }

    let thread = await ChatThread.findOne({ customerId, status: 'open' }).lean();
    if (!thread) {
      const customerUser = await User.findById(customerId).select('name phone').lean();
      thread = await ChatThread.create({
        customerId,
        customerName: customerUser?.name || req.user.name || 'Customer',
        customerPhone: customerUser?.phone || req.user.phone || '',
        status: 'open',
      });
      thread = thread.toObject();
    }

    const messages = await ChatMessage.find({ threadId: thread._id })
      .sort({ createdAt: 1 })
      .lean();

    return ok(res, 'Support chat thread loaded', { thread, messages });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// GET /api/support-chat/threads — List all customer chat threads for Admin & Service Supervisor
router.get('/threads', authorizeRoles('admin', 'service_sup'), async (req, res) => {
  try {
    const threads = await ChatThread.find({})
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();
    return ok(res, 'Support chat threads loaded', { threads });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// GET /api/support-chat/threads/:threadId/messages — Load messages for a thread & reset unreadCount
router.get('/threads/:threadId/messages', authorizeRoles('admin', 'service_sup', 'customer'), async (req, res) => {
  try {
    const { threadId } = req.params;
    const thread = await ChatThread.findById(threadId).lean();
    if (!thread) return fail(res, 'Thread not found', 404);
    if (req.user.role === 'customer' && String(thread.customerId) !== String(req.user._id)) {
      return fail(res, 'Forbidden', 403);
    }

    if (req.user.role !== 'customer' && thread.unreadCount > 0) {
      await ChatThread.updateOne({ _id: threadId }, { $set: { unreadCount: 0 } });
    }

    const messages = await ChatMessage.find({ threadId }).sort({ createdAt: 1 }).lean();
    return ok(res, 'Thread messages loaded', { thread, messages });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// POST /api/support-chat/message — Save message, broadcast via WebSocket, and push notify customer
router.post('/message', authorizeRoles('customer', 'service_sup', 'admin'), async (req, res) => {
  try {
    const { threadId, customerId, text } = req.body || {};
    const cleanText = String(text || '').trim();
    if (!cleanText) return fail(res, 'Message text is required', 400);

    let thread = threadId ? await ChatThread.findById(threadId) : null;
    if (!thread && customerId) {
      thread = await ChatThread.findOne({ customerId, status: 'open' });
    }
    if (!thread) {
      const targetCustomerId = customerId || req.user._id;
      const customerUser = await User.findById(targetCustomerId).select('name phone').lean();
      thread = await ChatThread.create({
        customerId: targetCustomerId,
        customerName: customerUser?.name || req.user.name || 'Customer',
        customerPhone: customerUser?.phone || req.user.phone || '',
        status: 'open',
      });
    }

    const senderRole = mapSenderRole(req.user.role);
    const senderName =
      req.user.name ||
      (senderRole === 'main_admin'
        ? 'Main Admin'
        : senderRole === 'service_supervisor'
        ? 'Service Supervisor'
        : 'Customer');

    const message = await ChatMessage.create({
      threadId: thread._id,
      senderId: req.user._id,
      senderRole,
      senderName,
      text: cleanText,
    });

    thread.lastMessage = cleanText;
    thread.unreadCount = senderRole === 'customer' ? (thread.unreadCount || 0) + 1 : 0;
    await thread.save();

    const payload = {
      threadId: String(thread._id),
      thread: thread.toObject(),
      message: message.toObject(),
    };

    // Broadcast to customer, admin, and service_sup rooms
    const rooms = [
      `customer:${String(thread.customerId)}`,
      `user:${String(thread.customerId)}`,
      'role:admin',
      'role:service_sup',
    ];
    emitRealtimeEvent('new_chat_message', payload, rooms);

    // Send FCM push notification to customer when Admin or Service Supervisor replies
    if (senderRole !== 'customer') {
      dispatchPushToUsers([thread.customerId], {
        title: 'Support Reply',
        body: cleanText,
        data: {
          type: 'support_chat',
          threadId: String(thread._id),
          screen: 'LiveChat',
        },
      }).catch(() => {});
    }

    return ok(res, 'Message sent', payload);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

export default router;
