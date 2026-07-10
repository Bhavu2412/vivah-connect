const express = require('express');
const router = express.Router();
const messageController = require('../../controllers/message');
const { protect } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { sendMessageSchema } = require('../../validators/message');

router.get('/conversations', protect, messageController.getConversations);
router.get('/conversations/:conversationId/messages', protect, messageController.getMessages);
router.post('/messages/send', protect, validate(sendMessageSchema), messageController.sendMessage);
router.delete('/messages/:messageId', protect, messageController.deleteMessage);

module.exports = router;