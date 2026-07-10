const { z } = require('zod');

// ─── Astro Chat ───────────────────────────────────────────────────────────────
const astroChatSchema = z.object({
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(500, 'Message must be at most 500 characters'),

  sessionId: z
    .string()
    .uuid('Invalid session ID format')
    .optional(),
});

// ─── Person sub-schema for kundali ───────────────────────────────────────────
const personSchema = z.object({
  name: z.string({ required_error: 'Name is required' }).trim().min(2).max(60),
  dob: z
    .string({ required_error: 'Date of birth is required' })
    .refine(v => !isNaN(new Date(v)), 'Invalid date of birth'),
  timeOfBirth: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be HH:MM')
    .optional(),
  placeOfBirth: z.string().trim().max(100).optional(),
  rashi:        z.string().trim().max(30).optional(),
  nakshatra:    z.string().trim().max(30).optional(),
});

// ─── Kundali Match ────────────────────────────────────────────────────────────
const kundaliMatchSchema = z.object({
  person1: personSchema,
  person2: personSchema,
});

// ─── Generate Horoscope ───────────────────────────────────────────────────────
const generateHoroscopeSchema = z.object({
  dateOfBirth: z
    .string({ required_error: 'Date of birth is required' })
    .refine(v => !isNaN(new Date(v)), 'Invalid date of birth'),
  timeOfBirth: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be HH:MM')
    .optional(),
  placeOfBirth: z
    .string({ required_error: 'Place of birth is required' })
    .trim()
    .min(2)
    .max(100),
});

// ─── Muhurat Query ────────────────────────────────────────────────────────────
const muhuratQuerySchema = z.object({
  month: z.coerce
    .number({ required_error: 'Month is required' })
    .int()
    .min(1, 'Month must be between 1 and 12')
    .max(12, 'Month must be between 1 and 12'),
  year: z.coerce
    .number({ required_error: 'Year is required' })
    .int()
    .min(2024)
    .max(2035, 'Year out of range'),
});

// ─── Rashi param ─────────────────────────────────────────────────────────────
const rashiParamSchema = z.object({
  name: z.enum(
    ['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces'],
    { invalid_type_error: 'Invalid rashi name' }
  ),
});

module.exports = {
  astroChatSchema,
  kundaliMatchSchema,
  generateHoroscopeSchema,
  muhuratQuerySchema,
  rashiParamSchema,
};