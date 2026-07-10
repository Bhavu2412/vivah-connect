const express = require('express');
const router = express.Router();
const adminController = require('../../controllers/admin');
const { protect, adminOnly } = require('../../middleware/auth');
const {
  listUsersQuerySchema,
  suspendUserSchema,
  pushNotificationSchema,
  mongoIdParamSchema,
} = require('../../validators/admin');

const { validate } = require('../../middleware/validate');
// All admin routes are protected
router.use(protect, adminOnly);

// Dashboard
router.get('/dashboard', adminController.getDashboardStats);

// Users
router.get('/suspended-users', validate(suspendUserSchema), adminController.getSuspendedUsers);
router.put('/users/:userId/suspend', validate(mongoIdParamSchema), adminController.suspendUser);
router.put('/users/:userId/unsuspend', validate(mongoIdParamSchema), adminController.unsuspendUser);

// Payments
router.get('/payments', adminController.getAllPayments);

module.exports = router;
