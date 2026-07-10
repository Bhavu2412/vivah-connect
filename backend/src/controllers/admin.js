const User = require('../models/User');
const Notification = require('../models/Notification');
const Payment = require('../models/Payment');
const { successResponse, errorResponse } = require('../utils/response');

exports.getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const verifiedUsers = await User.countDocuments({ isVerified: true });
    const premiumUsers = await User.countDocuments({ 'subscription.isActive': true });
    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    return successResponse(res, {
      totalUsers,
      verifiedUsers,
      premiumUsers,
      totalRevenue: totalRevenue[0]?.total || 0,
    }, 'Dashboard stats retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.getSuspendedUsers = async (req, res) => {
  try {
    const suspendedUsers = await User.find({ isSuspended: true });
    return successResponse(res, suspendedUsers, 'Suspended users retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.suspendUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.userId, { isSuspended: true }, { new: true });
    return successResponse(res, user, 'User suspended successfully.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.unsuspendUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.userId, { isSuspended: false }, { new: true });
    return successResponse(res, user, 'User unsuspended successfully.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find().populate('user', 'fullName email');
    return successResponse(res, payments, 'Payments retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
