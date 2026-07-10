const express = require('express');
const router = express.Router();
const authController = require('../../controllers/auth');
const { validate } = require('../../middleware/validate');
const {
  registerSchema,
  verifyOTPSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  socialLoginSchema,
  imageSchema,
} = require('../../validators/user/auth');
const { protect } = require('../../middleware/auth');

router.post('/register', validate(registerSchema), authController.register);
router.post('/upload-image', validate(imageSchema), protect , authController.updateImages);
router.post('/update-image', validate(imageSchema), protect , authController.updateImages);
router.post('/verify-otp', protect, validate(verifyOTPSchema), authController.verifyOTP);
router.post('/login', validate(loginSchema), authController.login);
router.post('/send-otp',protect , authController.generateOTP);
router.post('/social-login', validate(socialLoginSchema), authController.socialLogin);
router.post('/refresh-token', validate(refreshTokenSchema), authController.refreshToken);
router.post('/forgot-password', validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password/:token', validate(resetPasswordSchema), authController.resetPassword);
module.exports = router;
