const express = require('express');
const router = express.Router();
const interestController = require('../../controllers/interest');
const paymentController = require('../../controllers/payment');
const { protect } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');

const { createOrderSchema, verifyPaymentSchema } = require('../../validators/payment');
router.post('/payments/create-order', protect, validate(createOrderSchema), paymentController.createOrder);
router.post('/payments/verify', protect, validate(verifyPaymentSchema), paymentController.verifyPayment);
router.get('/subscription-status', protect, paymentController.getSubscriptionStatus);

module.exports = router;
