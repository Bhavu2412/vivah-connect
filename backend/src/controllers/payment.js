const Payment = require('../models/Payment');
const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/response');

const PLANS = {
  silver: { price: 499, months: 1, features: ['50 contacts', 'Basic search'] },
  gold: { price: 1499, months: 3, features: ['200 contacts', 'Advanced search'] },
  platinum: { price: 3999, months: 12, features: ['Unlimited contacts', 'Premium features'] },
};

exports.createOrder = async (req, res) => {
  try {
    const { plan } = req.body;
    if (!PLANS[plan]) return errorResponse(res, 'Invalid plan.', 400);

    const planDetails = PLANS[plan];
    const payment = await Payment.create({
      user: req.user._id,
      plan,
      amount: planDetails.price,
      durationMonths: planDetails.months,
    });

    return successResponse(res, payment, 'Order created successfully.', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.verifyPayment = async (req, res) => {
  try {
    const { paymentId, orderId, signature } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) return errorResponse(res, 'Payment not found.', 404);

    payment.razorpayPaymentId = paymentId;
    payment.razorpayOrderId = orderId;
    payment.razorpaySignature = signature;
    payment.status = 'paid';
    payment.paidAt = new Date();
    await payment.save();

    const planDetails = PLANS[payment.plan];
    const user = await User.findByIdAndUpdate(req.user._id, {
      subscription: {
        plan: payment.plan,
        startDate: new Date(),
        endDate: new Date(Date.now() + planDetails.months * 30 * 24 * 60 * 60 * 1000),
        isActive: true,
        contactsRemaining: planDetails.features[0].includes('Unlimited') ? 99999 : parseInt(planDetails.features[0]),
      },
    }, { new: true });

    return successResponse(res, { payment, user }, 'Payment verified successfully.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.getSubscriptionStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    return successResponse(res, user.subscription, 'Subscription retrieved.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
