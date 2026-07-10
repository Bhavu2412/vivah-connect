const { z } = require('zod');

// ─── Create Razorpay Order ────────────────────────────────────────────────────
const createOrderSchema = z.object({
  plan: z.enum(['silver', 'gold', 'platinum'], {
    required_error: 'Plan is required',
    invalid_type_error: 'Plan must be silver, gold or platinum',
  }),
});

// ─── Verify Payment ───────────────────────────────────────────────────────────
const verifyPaymentSchema = z.object({
  razorpayOrderId: z
    .string({ required_error: 'Razorpay order ID is required' })
    .startsWith('order_', 'Invalid Razorpay order ID'),

  razorpayPaymentId: z
    .string({ required_error: 'Razorpay payment ID is required' })
    .startsWith('pay_', 'Invalid Razorpay payment ID'),

  razorpaySignature: z
    .string({ required_error: 'Razorpay signature is required' })
    .min(10, 'Invalid signature'),
});

// ─── Cancel Subscription ──────────────────────────────────────────────────────
const cancelSubscriptionSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(300, 'Reason must be at most 300 characters')
    .optional(),
});

module.exports = { createOrderSchema, verifyPaymentSchema, cancelSubscriptionSchema };