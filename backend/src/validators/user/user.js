const { z } = require('zod');

// ─── Reusable sub-schemas ─────────────────────────────────────────────────────

const horoscopeSchema = z.object({
  dateOfBirth: z.string().optional(),
  timeOfBirth: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be in HH:MM format')
    .optional(),
  placeOfBirth: z.string().trim().max(100).optional(),
  rashi: z.string().trim().max(30).optional(),
  nakshatra: z.string().trim().max(30).optional(),
  gotra: z.string().trim().max(30).optional(),
  manglik: z.enum(['yes', 'no', 'partial']).optional(),
}).strict();

const partnerPreferenceSchema = z.object({
  ageMin: z.coerce.number().int().min(18).max(80).optional(),
  ageMax: z.coerce.number().int().min(18).max(80).optional(),
  heightMin: z.coerce.number().int().min(120).max(220).optional(),
  heightMax: z.coerce.number().int().min(120).max(220).optional(),
  religion: z.array(z.string().trim().min(1)).max(10).optional(),
  caste: z.array(z.string().trim().min(1)).max(20).optional(),
  education: z.array(z.string().trim().min(1)).max(10).optional(),
  profession: z.array(z.string().trim().min(1)).max(10).optional(),
  incomeMin: z.coerce.number().min(0).optional(),
  cities: z.array(z.string().trim().min(1)).max(20).optional(),
  maritalStatus: z.enum(['never_married', 'divorced', 'widowed']).optional(),
  complexion: z.array(z.string()).optional(),
})
  .strict()
  .refine(
    data => !data.ageMin || !data.ageMax || data.ageMin <= data.ageMax,
    { message: 'Minimum age cannot exceed maximum age', path: ['ageMin'] }
  )
  .refine(
    data => !data.heightMin || !data.heightMax || data.heightMin <= data.heightMax,
    { message: 'Minimum height cannot exceed maximum height', path: ['heightMin'] }
  );

const familySchema = z.object({
  fatherName: z.string().trim().max(60).optional(),
  fatherOccupation: z.string().trim().max(60).optional(),
  motherName: z.string().trim().max(60).optional(),
  motherOccupation: z.string().trim().max(60).optional(),
  siblings: z.coerce.number().int().min(0).max(20).optional(),
  familyType: z.enum(['Joint', 'Nuclear', 'Extended']).optional(),
  familyValues: z.enum(['Traditional', 'Moderate', 'Liberal']).optional(),
}).strict();

// ─── Update My Profile ────────────────────────────────────────────────────────
const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(60).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Must be a valid 10-digit Indian mobile number')
    .optional(),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
  dateOfBirth: z.string().optional(),
  atak: z.string().trim().max(100).optional(),
  city: z.string().trim().max(60).optional(),
  state: z.string().trim().max(60).optional(),
  country: z.string().trim().max(60).optional(),
  pincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits').optional(),
  religion: z.string().trim().min(2).max(40).optional(),
  caste: z.string().trim().max(40).optional(),
  subCaste: z.string().trim().max(40).optional(),
  motherTongue: z.string().trim().max(40).optional(),
  maritalStatus: z.enum(['never_married', 'divorced', 'widowed']).optional(),
  education: z.string().trim().max(100).optional(),
  college: z.string().trim().max(100).optional(),
  profession: z.string().trim().max(100).optional(),
  company: z.string().trim().max(100).optional(),
  annualIncome: z.string().trim().max(30).optional(),
  height: z.coerce.number().int().min(120, 'Height must be at least 120 cm').max(220, 'Height must be at most 220 cm').optional(),
  weight: z.coerce.number().int().min(30).max(200).optional(),
  complexion: z.string().trim().max(20).optional(),
  bodyType: z.string().trim().max(30).optional(),
  disability: z.boolean().optional(),
  diet: z.enum(['vegetarian', 'non_vegetarian', 'vegan', 'jain']).optional(),
  smoking: z.enum(['no', 'occasionally', 'yes']).optional(),
  drinking: z.enum(['no', 'occasionally', 'yes']).optional(),
  aboutMe: z.string().trim().max(1000, 'About me must be at most 1000 characters').optional(),
  family: familySchema.optional(),
}).strict();

const searchProfilesSchema = z.object({
  gender: z.enum(["Male", "Female", "Other"]),
  ageMin: z.coerce.number().min(18, "Minimum age must be at least 18").max(50, "Age seems too high").optional(),
  ageMax: z.coerce.number().min(18, "Minimum age must be at least 18").max(50, "Age seems too high").optional(),
  city: z.string().optional(),
  page: z.coerce.number().min(1, "Page must be at least 1"),
  limit: z.coerce.number().min(1, "Limit must be at least 1").max(50, "Limit cannot exceed 50"),
  maritalStatus: z.enum(['', 'never_married', 'divorced', 'widowed']).optional(),
  education: z.string().optional()
}).strict();
// ─── Update Horoscope ─────────────────────────────────────────────────────────
const updateHoroscopeSchema = horoscopeSchema;

// ─── Update Partner Preferences ───────────────────────────────────────────────
const updatePreferencesSchema = partnerPreferenceSchema;

// ─── Params: profile by ID ────────────────────────────────────────────────────
const profileIdParamsSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid profile ID'),
});

module.exports = {
  updateProfileSchema,
  updateHoroscopeSchema,
  updatePreferencesSchema,
  profileIdParamsSchema,
  searchProfilesSchema
};