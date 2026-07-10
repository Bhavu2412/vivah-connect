const { z } = require('zod');

// ─── Send Interest ────────────────────────────────────────────────────────────
const sendInterestSchema = z.object({
  receiverId: z.string()
});

// ─── Respond to Interest ──────────────────────────────────────────────────────
const respondInterestSchema = z.object({
  status: z.enum(['accepted', 'declined'], {
    required_error: 'Status is required',
    invalid_type_error: 'Status must be accepted or declined',
  }),
});

// ─── Mongo ID param ───────────────────────────────────────────────────────────
const mongoIdParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID format'),
});

module.exports = { sendInterestSchema, respondInterestSchema, mongoIdParamSchema };