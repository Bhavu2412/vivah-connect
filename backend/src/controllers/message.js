const { Conversation, Message } = require('../models/Message');
const { successResponse, errorResponse } = require('../utils/response');

exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate('participants', 'fullName profilePhoto')
      .populate('lastMessage')
      .sort({ lastMessageAt: -1 });

    return successResponse(res, conversations, 'Conversations retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const skip = (page - 1) * limit;
    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'fullName profilePhoto')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Message.countDocuments({ conversation: conversationId });

    await Message.updateMany(
      { conversation: conversationId, sender: { $ne: req.user._id }, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    return successResponse(res, { messages: messages.reverse(), total, page, pages: Math.ceil(total / limit) }, 'Messages retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const { conversationId, text } = req.body;
    if (!text || text.trim().length === 0) return errorResponse(res, 'Message cannot be empty.', 400);

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      text,
    });

    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      lastMessageAt: new Date(),
    });

    const populatedMessage = await message.populate('sender', 'fullName profilePhoto');
    return successResponse(res, populatedMessage, 'Message sent.', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    if (!message) return errorResponse(res, 'Message not found.', 404);
    if (!message.sender.equals(req.user._id)) return errorResponse(res, 'Unauthorized.', 403);

    await Message.findByIdAndDelete(req.params.messageId);
    return successResponse(res, null, 'Message deleted.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
