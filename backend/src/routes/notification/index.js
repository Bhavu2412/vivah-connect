const express = require('express');
const router = express.Router();
const notificationController = require('../../controllers/notification');
const { protect } = require('../../middleware/auth');


// Notification routes
router.get('/notifications', protect, notificationController.getNotifications);
router.get('/notifications/unread-count', protect, notificationController.getUnreadCount);
router.put('/notifications/:notificationId/read', protect, notificationController.markAsRead);
router.put('/notifications/mark-all-read', protect, notificationController.markAllAsRead);
router.delete('/notifications/:notificationId', protect, notificationController.deleteNotification);

module.exports = router;
