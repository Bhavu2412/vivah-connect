const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const horoscopeSchema = new mongoose.Schema({
  dateOfBirth: String,
  timeOfBirth: String,
  placeOfBirth: String,
  rashi: String,
  nakshatra: String,
  gotra: String,
  manglik: { type: String, enum: ['yes', 'no', 'partial'], default: 'no' },
  kundaliFile: String,
}, { _id: false });

const partnerPreferenceSchema = new mongoose.Schema({
  ageMin: { type: Number, default: 21 },
  ageMax: { type: Number, default: 35 },
  heightMin: { type: Number, default: 150 },
  heightMax: { type: Number, default: 190 },
  atak: [String],
  education: [String],
  profession: [String],
  incomeMin: Number,
  cities: [String],
}, { _id: false });

const familySchema = new mongoose.Schema({
  fatherName: String,
  fatherOccupation: String,
  motherName: String,
  motherOccupation: String,
  siblings: { type: Number, default: 0 },
  familyType: { type: String, enum: ['Joint', 'Nuclear', 'Extended'] },
  familyValues: { type: String, enum: ['Traditional', 'Moderate', 'Liberal'] },
}, { _id: false });

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  managedAdmin: Boolean,
  googleId: {type:String, unique:true, sparse:true, select:false},
  phone: { type: String, unique: true, sparse: true },
  password: { type: String, required: true, minlength: 6, select: false },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
  dateOfBirth: { type: Date, required: true },
  atak: String,
  gallery: { type: [String], select: false },
  portrait: String, religion: String, community: String, language: String,
  diet: String, hobbies: String, familySummary: String, expectations: String,
  seeking: String, preferredMin: Number, preferredMax: Number,
  maritalStatus: { type: String, enum: ['never_married', 'divorced', 'widowed', 'separated'], default: 'never_married' },
  city: String,
  state: String,
  country: { type: String, default: 'India' },
  pincode: String,
  education: String,
  college: String,
  profession: String,
  annualIncome: String,
  height: Number,
  devottee: { type: String, enum: ['swaminarayan', 'sadhyay', "none"] },
  aboutMe: String,
  favourites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  horoscope: horoscopeSchema,
  family: familySchema,
  partnerPreferences: partnerPreferenceSchema,

  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  verifiedAt: Date,
  demoMatched: Boolean,
  photoVersion: { type: Number, default: 0 },
  isVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  isSuspended: { type: Boolean, default: false },
  isProfileComplete: { type: Boolean, default: false },
  profileCompleteness: { type: Number, default: 0 },

  subscription: {
    plan: { type: String, enum: ['free', 'silver', 'gold', 'platinum'], default: 'free' },
    startDate: Date,
    endDate: Date,
    isActive: { type: Boolean, default: false },
    contactsRemaining: { type: Number, default: 0 },
  },
  otp: { code: String, expiresAt: Date },

  resetPasswordToken: String,
  resetPasswordExpire: Date,

  refreshTokens: [String],
  blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  profileViews: { type: Number, default: 0 },
  lastSeen: Date,
  joinedAt: { type: Date, default: Date.now },
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.calculateCompleteness = function () {
  const fields = [
    this.fullName, this.email, this.phone, this.gender, this.dateOfBirth,
    this.city, this.state, this.education, this.profession,
     this.aboutMe, this.horoscope?.rashi,
    this.family?.fatherOccupation, this.annualIncome, this.height,
    this.family?.fatherName, this.family?.motherName, this.college, this.family?.siblings,
  ];
  const filled = fields.filter(Boolean).length;
  return Math.round((filled / fields.length) * 100);
};

userSchema.virtual('age').get(function () {
  if (!this.dateOfBirth) return null;
  const now = new Date();
  const birth = this.dateOfBirth;
  const beforeBirthday = now.getUTCMonth() < birth.getUTCMonth() ||
    (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate());
  return now.getUTCFullYear() - birth.getUTCFullYear() - Number(beforeBirthday);
});

userSchema.set('toJSON', { virtuals: true });
userSchema.set('toObject', { virtuals: true });

userSchema.index({ religion: 1, gender: 1, city: 1, isActive: 1, isSuspended: 1 });

module.exports = mongoose.model('User', userSchema);
