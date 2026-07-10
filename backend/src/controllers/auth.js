const crypto = require('crypto');
const User = require('../models/User');
const UploadedFile = require('../models/UploadFile');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { sendEmail, emailTemplates } = require('../utils/email');
const { successResponse, errorResponse } = require('../utils/response');
const UploadFile = require('../models/UploadFile');

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

exports.register = async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      password,
      gender,
      dateOfBirth,
      atak,
      city,
      state,
      country,
      education,
      college,
      profession,
      annualIncome,
      family,
      partnerPreferences,
    } = req.body;

    const existing = await User.findOne({ $or: [{ email }, { phone }] });
    if (existing) return errorResponse(res, 'Email or phone already registered.', 400);

    const user = await User.create({
      fullName,
      email,
      phone,
      password,
      gender,
      dateOfBirth: new Date(dateOfBirth),
      atak,
      city,
      state,
      country,
      education,
      college,
      profession,
      annualIncome,
      family,
      partnerPreferences,
    });

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);
    user.profileCompleteness = user.calculateCompleteness();
    user.refreshTokens = [refreshToken];
    await user.save({ validateBeforeSave: false });
    // await sendEmail({ to: email, subject: 'Welcome to Vivah!', html: emailTemplates.welcomeEmail(fullName) });

    return successResponse(
      res,
      { accessToken, refreshToken, user: sanitizeUser(user, "") },
      'Registration successful.',
      201,
    );
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.updateImages = async (req, res) => {
  try {
    const { image_base64, index } = req.body;
    const userId = req.user._id;
    console.log('Updating image for user:', userId, 'at index:', index);
    const uploadedFile = await UploadedFile.findOneAndUpdate(
      { user: userId, index },
      { image_base64 },
      { new: true, upsert: true }
    );

    return successResponse(res, { uploadedFile }, 'Image updated successfully.', 200);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
}
exports.generateOTP = async (req, res) => {
  const userId  = req.user._id;
  const otp = generateOTP();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // OTP valid for 5 minutes

  try {
    const user = await User.findByIdAndUpdate(userId, { otp: { code: otp, expiresAt } }, { new: true });
    if (!user) return errorResponse(res, 'User not found.', 404);

    // await sendEmail({ to: user.email, subject: 'Your OTP Code', html: emailTemplates.otpEmail(otp) });
    console.log("otp is ---------->",otp);
    return successResponse(res, null, 'OTP sent to your email.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
}

exports.verifyOTP = async (req, res) => {
  try {
    const { otp } = req.body;
    const userId = req.user._id;
    const user = await User.findById(userId);
    if (!user) return errorResponse(res, 'User not found.', 404);
    if (!user.otp || user.otp.code !== otp) return errorResponse(res, 'Invalid OTP.', 400);
    if (user.otp.expiresAt < new Date()) return errorResponse(res, 'OTP expired. Request a new one.', 400);

    user.isVerified = true;
    user.otp = undefined;
    await user.save();

    // await sendEmail({ to: user.email, subject: 'Welcome to Vivah!', html: emailTemplates.welcomeEmail(user.fullName) });

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshTokens.push(refreshToken);
    await user.save({ validateBeforeSave: false });
    let profile_photo = UploadFile.findOne({_id:user._id, index:0});
    if(!profile_photo)  profile_photo.image_base64 = ""
    return successResponse(res, { accessToken, refreshToken, user: sanitizeUser(user, profile_photo.image_base64) }, 'Account verified successfully.');
  } catch (err) {
    console.log("errr", err);
    return errorResponse(res, err.message, 500);
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password +refreshTokens');
    if (!user) return errorResponse(res, 'Invalid email or password.', 401);
    // if (!user.isVerified) return errorResponse(res, 'Please verify your account first.', 403);
    if (user.isSuspended) return errorResponse(res, 'Account suspended. Contact support.', 403);
    const isMatch = await user.matchPassword(password);
    if (!isMatch) return errorResponse(res, 'Invalid email or password.', 401);
    console.log("user._id is ", user._id);
    let profile_photo = await UploadFile.findOne({user:user._id, index:0});
    if(!profile_photo){
      profile_photo = {};
      profile_photo.image_base64 = ""
    }
    console.log("profile_photo is --------->",profile_photo)
    user.lastSeen = new Date();
    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshTokens = [...(user.refreshTokens || []).slice(-4), refreshToken];
    await user.save({ validateBeforeSave: false });

    return successResponse(res, { accessToken, refreshToken, user: sanitizeUser(user, profile_photo.image_base64) }, 'Login successful.');
  } catch (err) {
    console.log("err", err);
    return errorResponse(res, err.message, 500);
  }
};

exports.socialLogin = async (req, res) => {
  try {
    const { provider, providerId, email, fullName, profilePhoto } = req.body;
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        fullName, email, password: crypto.randomBytes(16).toString('hex'),
        gender: 'male', dateOfBirth: new Date('1990-01-01'),
        isVerified: true, profilePhoto,
      });
    }
    user.lastSeen = new Date();
    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshTokens = [...(user.refreshTokens || []).slice(-4), refreshToken];
    await user.save({ validateBeforeSave: false });

    return successResponse(res, { accessToken, refreshToken, user: sanitizeUser(user, "") }, 'Social login successful.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return errorResponse(res, 'Refresh token required.', 400);

    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id).select('+refreshTokens');
    if (!user || !user.refreshTokens.includes(refreshToken)) {
      return errorResponse(res, 'Invalid refresh token.', 401);
    }

    const newAccessToken = generateAccessToken(user._id, user.role);
    const newRefreshToken = generateRefreshToken(user._id);
    user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);
    user.refreshTokens.push(newRefreshToken);
    await user.save({ validateBeforeSave: false });

    return successResponse(res, { accessToken: newAccessToken, refreshToken: newRefreshToken }, 'Token refreshed.');
  } catch (err) {
    return errorResponse(res, 'Invalid or expired refresh token.', 401);
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return errorResponse(res, 'No account found with this email.', 404);

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpire = new Date(Date.now() + 60 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    // await sendEmail({ to: user.email, subject: 'Vivah Password Reset', html: emailTemplates.passwordReset(resetUrl) });
    console.log("resetUrl ---------->", resetUrl);
    return successResponse(res, null, 'Password reset link sent to your email.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: new Date() },
    });
    if (!user) return errorResponse(res, 'Invalid or expired reset token.', 400);

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    return successResponse(res, null, 'Password reset successful. Please login.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    const user = await User.findById(req.user._id).select('+refreshTokens');
    user.refreshTokens = (user.refreshTokens || []).filter(t => t !== refreshToken);
    await user.save({ validateBeforeSave: false });
    return successResponse(res, null, 'Logged out successfully.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const sanitizeUser = (user, profile_photo) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  gender: user.gender,
  role: user.role,
  profilePhoto: user.profilePhoto,
  isVerified: user.isVerified,
  subscription: user.subscription,
  profileCompleteness: user.profileCompleteness,
  profile_photo: profile_photo,
  city: user.city
});
