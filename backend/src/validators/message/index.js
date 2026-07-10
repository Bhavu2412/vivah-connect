const { z } = require('zod');

// ─── Send Message ─────────────────────────────────────────────────────────────
const sendMessageSchema = z.object({
  receiverId: z
    .string({ required_error: 'Receiver ID is required' })
    .regex(/^[a-f\d]{24}$/i, 'Invalid receiver ID'),

  text: z
    .string({ required_error: 'Message text is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(1000, 'Message must be at most 1000 characters'),
});

// ─── Pagination query ──────────────────────────────────────────────────────────
const paginationQuerySchema = z.object({
  page:  z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

// ─── Conversation ID param ─────────────────────────────────────────────────────
const conversationIdParamSchema = z.object({
  conversationId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid conversation ID'),
});

// ─── Block / Report user ───────────────────────────────────────────────────────
const reportUserSchema = z.object({
  reason: z
    .string({ required_error: 'Reason is required' })
    .trim()
    .min(5, 'Please provide a reason (at least 5 characters)')
    .max(500, 'Reason must be at most 500 characters'),

  category: z
    .enum(['fake_profile', 'harassment', 'spam', 'inappropriate_content', 'fraud', 'other'])
    .optional(),
});

module.exports = {
  sendMessageSchema,
  paginationQuerySchema,
  conversationIdParamSchema,
  reportUserSchema,
};