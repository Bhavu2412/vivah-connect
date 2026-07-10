const { z } = require('zod');

// ─── List Users Query ─────────────────────────────────────────────────────────
const listUsersQuerySchema = z.object({
  page:      z.coerce.number().int().min(1).default(1),
  limit:     z.coerce.number().int().min(1).max(100).default(20),
  search:    z.string().trim().max(100).optional(),
  religion:  z.string().trim().optional(),
  gender:    z.enum(['male', 'female', 'other']).optional(),
  plan:      z.enum(['free', 'silver', 'gold', 'platinum']).optional(),
  verified:  z.enum(['true', 'false']).optional(),
  suspended: z.enum(['true', 'false']).optional(),
});

// ─── Suspend User ─────────────────────────────────────────────────────────────
const suspendUserSchema = z.object({
  suspend: z.boolean({ required_error: 'suspend (boolean) is required' }),
  reason:  z.string().trim().max(300).optional(),
});

// ─── Send Push Notification ───────────────────────────────────────────────────
const pushNotificationSchema = z.object({
  userIds: z
    .array(z.string().regex(/^[a-f\d]{24}$/i, 'Invalid user ID'))
    .min(1, 'At least one user ID is required')
    .max(1000, 'Cannot send to more than 1000 users at once'),

  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(2)
    .max(80, 'Title must be at most 80 characters'),

  body: z
    .string({ required_error: 'Body is required' })
    .trim()
    .min(2)
    .max(300, 'Body must be at most 300 characters'),

  type: z
    .enum(['system', 'match_suggestion', 'subscription_activated'])
    .default('system'),
});

// ─── Mongo ID param ───────────────────────────────────────────────────────────
const mongoIdParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID format'),
});

module.exports = {
  listUsersQuerySchema,
  suspendUserSchema,
  pushNotificationSchema,
  mongoIdParamSchema,
};