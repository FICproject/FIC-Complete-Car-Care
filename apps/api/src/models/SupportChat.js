import mongoose from 'mongoose';

const chatThreadSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    customerName: { type: String, default: 'Customer', trim: true },
    customerPhone: { type: String, default: '', trim: true },
    assignedWorkshopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Franchise',
      default: null,
    },
    supervisorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['open', 'resolved'],
      default: 'open',
      index: true,
    },
    lastMessage: { type: String, default: '' },
    unreadCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

chatThreadSchema.index({ updatedAt: -1 });

const chatMessageSchema = new mongoose.Schema(
  {
    threadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatThread',
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    senderRole: {
      type: String,
      enum: ['customer', 'service_supervisor', 'main_admin'],
      required: true,
    },
    senderName: { type: String, default: 'User', trim: true },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

chatMessageSchema.index({ threadId: 1, createdAt: 1 });

export const ChatThread = mongoose.model('ChatThread', chatThreadSchema);
export const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);
