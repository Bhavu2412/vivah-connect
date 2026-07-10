const { z } = require('zod');

// ─── Register ────────────────────────────────────────────────────────────────
const registerSchema = z.object({
  fullName: z.string({ required_error: 'Full name is required' }).trim().min(2).max(60),
  email: z.string({ required_error: 'Email is required' }).trim().toLowerCase().email(),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/).optional(),
  password: z.string({ required_error: 'Password is required' }).min(6).max(72)
    .regex(/[A-Z]/).regex(/[0-9]/),
  gender: z.enum(['Male', 'Female', 'Other'], { required_error: 'Gender is required' }),
  dateOfBirth: z.string({ required_error: 'Date of birth is required' })
    .refine(val => val.split('/').length === 3, 'Date must be in DD/MM/YYYY format')
    .transform(val => {
      const [day, month, year] = val.split('/').map(Number);
      return new Date(year, month - 1, day);
    })
    .refine(dob => {
      const age = (Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      return age >= 18 && age <= 80;
    }, 'Must be between 18 and 80 years old'),
  atak: z.string({ required_error: 'Atak is required' }).trim().min(2),
  city: z.string({ required_error: 'City is required' }).trim(),
  state: z.string({ required_error: 'State is required' }).trim(),
  country: z.string().trim().optional(),
  education: z.string({ required_error: 'Education is required' }).trim(),
  college: z.string({ required_error: 'College is required' }).trim(),
  profession: z.string({ required_error: 'Profession is required' }).trim(),
  annualIncome: z.string({ required_error: 'Annual income is required' }).trim(),
  family: z.object({
    fatherOccupation: z.string().trim(),
    motherOccupation: z.string().trim(),
    siblings: z.number().nonnegative(),
    familyType: z.string(),
    // familyValues: z.string(),
  }),
  partnerPreferences: z.object({
    ageMin: z.number(),
    heightMin: z.number(),
    education: z.string(),
    cities: z.array(z.string()),
  }),

  images: z.array(z.string()).optional(),
});

// ─── Verify OTP ──────────────────────────────────────────────────────────────
const verifyOTPSchema = z.object({
  otp: z
    .string({ required_error: 'OTP is required' })
    .length(6, 'OTP must be exactly 6 digits')
    .regex(/^\d{6}$/, 'OTP must contain only digits'),
});

// ─── Login ───────────────────────────────────────────────────────────────────
const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),

  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

// ─── Social Login ─────────────────────────────────────────────────────────────
const socialLoginSchema = z.object({
  provider: z.enum(['google', 'facebook'], { required_error: 'Provider is required' }),
  providerId: z.string({ required_error: 'Provider ID is required' }).min(1),
  email: z.string({ required_error: 'Email is required' }).email(),
  fullName: z.string({ required_error: 'Full name is required' }).min(2),
  profilePhoto: z.string().url('Invalid photo URL').optional(),
});

// ─── Forgot Password ──────────────────────────────────────────────────────────
const forgotPasswordSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
});

// ─── Reset Password ───────────────────────────────────────────────────────────
const resetPasswordSchema = z.object({
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(72)
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),

  confirmPassword: z.string({ required_error: 'Please confirm your password' }),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

// ─── Refresh Token ────────────────────────────────────────────────────────────
const refreshTokenSchema = z.object({
  refreshToken: z
    .string({ required_error: 'Refresh token is required' })
    .min(10, 'Invalid refresh token'),
});

const imageSchema = z.object({
  image_base64: z.string({ required_error: 'Image base64 is required' }).min(1, 'Image base64 cannot be empty'),
  index: z.number({ required_error: 'Index is required' }).int('Index must be an integer').nonnegative('Index must be non-negative'),
});

module.exports = {
  registerSchema,
  verifyOTPSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  refreshTokenSchema,
  socialLoginSchema,
  imageSchema
};