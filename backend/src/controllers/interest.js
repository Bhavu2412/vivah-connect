const Interest = require('../models/Interest');
const User = require('../models/User');
const { Conversation } = require('../models/Message');
const Notification = require('../models/Notification');
const { successResponse, errorResponse } = require('../utils/response');
const { sendEmail, emailTemplates } = require('../utils/email');
const UploadFile = require('../models/UploadFile');
const { encryptWithRSA, decryptWithRSA } = require('../utils');

exports.sendInterest = async (req, res) => {
  try {
    const { receiverId, message } = req.body;
    const senderId = req.user._id;

    if (senderId.equals(receiverId)) return errorResponse(res, 'Cannot send interest to yourself.', 400);

    const existing = await Interest.findOne({ sender: senderId, receiver: receiverId });
    if (existing) return errorResponse(res, 'Interest already sent to this profile.', 400);
    const reverse_existing = await Interest.findOne({ receiver: senderId, sender: receiverId });
    if(reverse_existing){
      reverse_existing.status = "matched";
      await reverse_existing.save();
      await Notification.create({
        user: receiverId,
        type: 'interest_updated',
        title: 'New Match Received',
        body: `${req.user.fullName} has shown interest in your profile.`,
        data: { existing: reverse_existing._id, senderId },
      });
    }else{
      const interest = await Interest.create({ sender: senderId, receiver: receiverId, message });
      await Notification.create({
        user: receiverId,
        type: 'interest_received',
        title: 'New Interest Received',
        body: `${req.user.fullName} has shown interest in your profile.`,
        data: { interestId: interest._id, senderId },
      });
    }


    const receiver = await User.findById(receiverId);
    // await sendEmail({ to: receiver.email, subject: 'New Interest Received!', html: emailTemplates.interestReceived(req.user.fullName) });

    return successResponse(res, reverse_existing, 'Interest sent successfully.', 201);
  } catch (err) {
    console.log("error is -------->",err);
    return errorResponse(res, err.message, 500);
  }
};

exports.getInterests = async (req, res) => {
  try {
    const userId = req.user._id;
    const { send } = req.body;

    const filter = send
      ? { sender: userId, status:"pending" }
      : { receiver: userId, status: "pending" };

    const u1 = await User.findOne({_id: userId});
      
    const interests = await Interest.find(filter);
    const otherUserIds = interests.map((i) =>
      send ? i.receiver : i.sender
    );

    let users = await User.find({ _id: { $in: otherUserIds } },{education:1, dateOfBirth:1, city:1, profession: 1, fullName:1});
    users = await Promise.all( 
      users.map(async u=>{
        const profile_photo = await UploadFile.findOne({user:u._id, index:0});
        const {_id, ...rest} = u._doc;
        const id = encryptWithRSA(u._id);
        return{
          profile_photo: profile_photo.image_base64,
          id: id,
          favourites: u1?.favourites?.includes(_id),
          ...rest
        }
      })
    )
    console.log("Users", users)
    return successResponse(res, users, 'Interests retrieved.');
  } catch (err) {
    console.log(err);
    return errorResponse(res, err.message, 500);
  }
};

exports.getMatches = async (req, res) => {
  try {
    const userId = req.user._id;
    console.log("usrID", userId);
    const sentInterests = await Interest.find({ $or: [{ sender: userId}, {receiver: userId }], status: 'matched' });
    const sentToIds = sentInterests.map((i) => !i.receiver.equals(userId) ? i.receiver: i.sender);
    const u1 = await User.findOne({_id: userId});
    let users = await User.find({ _id: { $in: sentToIds } },{education:1, city:1, profession: 1, dateOfBirth:1, fullName:1});
    users = await Promise.all( 
      users.map(async u=>{
        const profile_photo = await UploadFile.findOne({user:u._id, index:0});
        const {_id, ...rest} = u._doc;
        const id = encryptWithRSA(u._id);
        return{
          profile_photo: profile_photo.image_base64,
          id: id,
          favourites: u1?.favourites?.includes(_id),
          ...rest
        }
      })
    )
    console.log("Users&&&&&&&",sentInterests, sentToIds, users  )
    return successResponse(res, users, 'Matches retrieved.');
  } catch (err) {
    console.log(err);
    return errorResponse(res, err.message, 500);
  }
};

exports.respondToInterest = async (req, res) => {
  try {
    const { interestId, status } = req.body;
    if (!['accepted', 'declined'].includes(status)) return errorResponse(res, 'Invalid status.', 400);

    const interest = await Interest.findByIdAndUpdate(interestId, { status, respondedAt: new Date() }, { new: true });

    if (status === 'accepted') {
      let conversation = await Conversation.findOne({ participants: { $all: [interest.sender, interest.receiver] } });
      if (!conversation) {
        conversation = await Conversation.create({ participants: [interest.sender, interest.receiver] });
      }

      await Notification.create({
        user: interest.sender,
        type: 'interest_accepted',
        title: 'Interest Accepted!',
        body: 'Your interest has been accepted. Start chatting now!',
        data: { interestId },
      });
    }

    return successResponse(res, interest, 'Interest updated successfully.');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

exports.addFavourites = async (req,res) => {
  try{
    let person_user_id = req.user._id;
    let userId = decryptWithRSA(req.body.userId)

    let user = await User.findOne({_id: person_user_id});
    if(!user){
      errorResponse(res, err.message, 404 );
    }
    user.favourites = [...(user.favourites || []), userId];
    user.save();
    successResponse(res, {message:"Favourite added successfully", success: true}, 200);
  } catch(err){
    console.log("error is ----------->", err);
    errorResponse(res, err.message, 500)
  }
}

exports.getFavourites = async (req,res) => {
  try{
    let person_user_id = req.user._id;

    let user = await User.findOne({_id: person_user_id}).lean();
    if(!user){
      errorResponse(res, err.message, 404 );
    }
    let favouriteUsers = await User.find({_id: {$in:user.favourites}},{fullName: 1, dateOfBirth: 1, education: 1, city: 1, profession: 1}).lean()
    console.log("favourite user is ", favouriteUsers);
    favouriteUsers = await Promise.all(
      favouriteUsers.map(async u => {
        const profile_image = await UploadFile.findOne({user: u._id, index:0}); 
        console.log("profile_image------------------>", profile_image);
        const {_id, ...rest} = u;
        return {
          id: encryptWithRSA(_id),
          photo: profile_image.image_base64,
          favourites: true,
          ...rest,
        }
      })
    )
    successResponse(res, {message:"Favourite fetched successfully", success: true, users: favouriteUsers}, 200);
  } catch(err){
    console.log("error is ----------->", err);
    errorResponse(res, err.message, 500)
  }
}
