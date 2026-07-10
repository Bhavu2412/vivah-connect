const { late, literal } = require('zod');
const UploadFile = require('../models/UploadFile');
const User = require('../models/User');
const { successResponse, errorResponse, getDateFromAge } = require('../utils/response');
const { decryptWithRSA, encryptWithRSA } = require('../utils');
const Interest = require('../models/Interest');

exports.getProfile = async (req, res) => {
  try {
    let user = await User.findById(req.user._id,{subscription:0, _id:0, role:0, blockedUsers:0, joinedAt:0, createdAt:0, updatedAt:0,__v:0, otp:0});
    const profileImage = await UploadFile.findOne({ user: req.user._id, index: 0 });
    if(!profileImage || !user){
      return errorResponse(res, 'Profile not found.', 404);
    }
    let data = {
      profile_photo: profileImage.image_base64,
      ...user._doc
    }
    return successResponse(res, data, 'Profile retrieved successfully.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.getPhotos = async (req, res) => {
  try {
    let req_id = req.body._id || req.user._id;
    let user = await User.findById(req_id);

    const profileImage = await UploadFile.find({ user: req_id }).sort({index:1});
    if(!profileImage || !user){
      return errorResponse(res, 'Profile not found.', 404);
    }
    let data = {
      photos: profileImage,
    }
    return successResponse(res, data, 'Profile retrieved successfully.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
exports.blockUser = async (req,res) =>{
  try{
    const userId = decryptWithRSA(req.body.userId);
    const user = await User.findOne({_id: req.user._id});
    user.blockedUsers = [...(user.blockedUsers || []), userId];
    await user.save()
    return successResponse(res, {}, 'User Blocked successfully');
  } catch (err) {
    console.log("err",err);
    return errorResponse(res, err.message, 500);
  }

}
exports.updateProfile = async (req, res) => {
  try {
    const allowedFields = [
      'fullName',
      'phone',
      'gender',
      'dateOfBirth',
      'atak',
      'aboutMe',
      'city',
      'state',
      'country',
      'pincode',
      'religion',
      'caste',
      'subCaste',
      'motherTongue',
      'maritalStatus',
      'education',
      'college',
      'profession',
      'company',
      'annualIncome',
      'height',
      'weight',
      'complexion',
      'bodyType',
      'disability',
      'diet',
      'smoking',
      'drinking',
      'family',
    ];

    const updatePayload = Object.fromEntries(
      allowedFields
        .filter((field) => Object.prototype.hasOwnProperty.call(req.body, field))
        .map((field) => [field, req.body[field]]),
    );

    const user = await User.findByIdAndUpdate(req.user._id, updatePayload, { new: true });

    user.profileCompleteness = user.calculateCompleteness();
    user.isProfileComplete = user.profileCompleteness >= 60;
    await user.save();

    return successResponse(res, user, 'Profile updated successfully.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.uploadProfilePhoto = async (req, res) => {
  try {
    if (!req.file) return errorResponse(res, 'No file uploaded.', 400);

    const user = await User.findByIdAndUpdate(req.user._id, {
      profilePhoto: `/uploads/${req.file.filename}`,
    }, { new: true });

    return successResponse(res, user, 'Profile photo updated successfully.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.searchProfiles = async (req, res) => {
  try {
    const { gender, ageMin, ageMax, city, religion, page = 1, limit = 10, maritalStatus, education } = req.query;
    const userId = req.user._id; 
    const query = {
      isActive: true,
      isSuspended: false,
      _id: { $ne: req.user._id },
    };
    const u = await User.findOne({_id: userId});
    if (gender) query.gender = gender;
    if (city) query.city = new RegExp(city, 'i');
    if (ageMax || ageMin) {
      query.dateOfBirth = {};
      if (ageMax) {
        query.dateOfBirth.$gt = getDateFromAge(ageMax, true);
      }

      if (ageMin) {
        query.dateOfBirth.$lt = getDateFromAge(ageMin, false);
      }
    }
    if(maritalStatus){
      query.maritalStatus = maritalStatus;
    }
    if(education){
      query.education = education;
    }
    const skip = (page - 1) * limit;
    const profiles = await User.find(query, {fullName:1, dateOfBirth:1, education: 1, city:1, _id:1, profession:1}
    ).limit(limit).skip(skip).lean();
    const total = await User.countDocuments(query);

    const profilesWithPhotos = await Promise.all(
      profiles.map(async (p) => {
        const photoDoc = await UploadFile.findOne({ user: p._id, index: 0 });

        const {_id, ...rest} = p
        return {
          ...rest,
          id: encryptWithRSA(_id),
          profile_photo: photoDoc?.image_base64 || null,
          favourites: u.favourites.includes(_id)
        };
      }),
    );

    return successResponse(
      res,
      { profiles: profilesWithPhotos, total, page, pages: Math.ceil(total / limit) },
      'Profiles retrieved.',
    );
  } catch (err) {
    console.log("errors-----------------", err);
    return errorResponse(res, err.message, 500);
  }
};


exports.getProfileById = async (req, res) => {
  try {
    req.params.id = decryptWithRSA(decodeURIComponent(req.params.id));
    const matches = await Interest.find({$or:[{sender: req.params.id, receiver:req.user_id},{sender:req.user._id  ,receiver:req.params.id}], status:"matched"})
    const profile = await User.findById(req.params.id, {subscription: 0, otp:0, role:0, isVerified:0, refreshTokens:0, jointedAt:0, });
    if (!profile) return errorResponse(res, 'Profile not found.', 404);
    const user = await User.findOne({_id: req.user._id});
    profile.profileViews += 1;
    await profile.save();
    const images = await UploadFile.find({user: profile._id},{image_base64: 1, _id:0}).sort({index:1});
    delete profile._id;
    return successResponse(res, {profile: profile, images: images, favourites: user.favourites.includes(req.params.id), matches: !!matches}, 'Profile retrieved successfully.');
  } catch (err) {
    console.log("error is", err);
    return errorResponse(res, err.message, 500);
  }
};
