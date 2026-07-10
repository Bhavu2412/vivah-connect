const Notification = require('../models/Notification');
const { successResponse, errorResponse } = require('../utils/response');

exports.getNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Notification.countDocuments({ user: req.user._id });

    return successResponse(res, {
      notifications,
      total,
      page,
      pages: Math.ceil(total / limit),
    }, 'Notifications retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.notificationId,
      { isRead: true, readAt: new Date() },
      { new: true }
    );

    return successResponse(res, notification, 'Notification marked as read.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    return successResponse(res, null, 'All notifications marked as read.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.deleteNotification = async (req, res) => {
  try {
    await Notification.findByIdAndDelete(req.params.notificationId);
    return successResponse(res, null, 'Notification deleted.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({ user: req.user._id, isRead: false });
    return successResponse(res, { unreadCount: count }, 'Unread count retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
