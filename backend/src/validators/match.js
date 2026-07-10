const { z } = require('zod');

// ─── Search Profiles Query ────────────────────────────────────────────────────
const searchQuerySchema = z.object({
  page:          z.coerce.number().int().min(1).default(1),
  limit:         z.coerce.number().int().min(1).max(50).default(12),
  ageMin:        z.coerce.number().int().min(18).max(80).optional(),
  ageMax:        z.coerce.number().int().min(18).max(80).optional(),
  heightMin:     z.coerce.number().int().min(120).max(220).optional(),
  heightMax:     z.coerce.number().int().min(120).max(220).optional(),
  religion:      z.string().trim().optional(),       // comma-separated
  caste:         z.string().trim().optional(),
  education:     z.string().trim().optional(),
  profession:    z.string().trim().optional(),
  city:          z.string().trim().max(60).optional(),
  maritalStatus: z.string().trim().optional(),
  gender:        z.enum(['male', 'female', 'other']).optional(),
  incomeMin:     z.coerce.number().min(0).optional(),
  sortBy:        z.enum(['newest', 'popular', 'boosted']).default('newest'),
})
  .refine(
    d => !d.ageMin || !d.ageMax || d.ageMin <= d.ageMax,
    { message: 'ageMin cannot be greater than ageMax', path: ['ageMin'] }
  )
  .refine(
    d => !d.heightMin || !d.heightMax || d.heightMin <= d.heightMax,
    { message: 'heightMin cannot be greater than heightMax', path: ['heightMin'] }
  );

// ─── Mongo ID param ───────────────────────────────────────────────────────────
const mongoIdParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID format'),
});

module.exports = { searchQuerySchema, mongoIdParamSchema };