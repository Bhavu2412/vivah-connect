const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  pairKey: { type: String, unique: true, sparse: true },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  lastMessageAt: Date,
  isBlocked: { type: Boolean, default: false },
}, { timestamps: true });

conversationSchema.index({ participants: 1 });

const messageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, maxlength: 1000 },
  isRead: { type: Boolean, default: false },
  readAt: Date,
}, { timestamps: true });

messageSchema.index({ conversation: 1, createdAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);
const Message = mongoose.model('Message', messageSchema);

module.exports = { Conversation, Message };
