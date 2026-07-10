const express = require('express');
const router = express.Router();
const profileController = require('../../controllers/profile');
const { protect } = require('../../middleware/auth');
const upload = require('../../middleware/upload');
const { validate } = require('../../middleware/validate');
const {
  updateProfileSchema,
  searchProfilesSchema,
  sendInterestSchema,
  respondInterestSchema,
  sendMessageSchema,
  createOrderSchema,
  verifyPaymentSchema,
} = require('../../validators/user/user');

// Profile routes
router.get('/me', protect, profileController.getProfile);
router.put('/update', protect, validate(updateProfileSchema), profileController.updateProfile);
router.post('/upload-photo', protect, upload.single('profilePhoto'), profileController.uploadProfilePhoto);
router.get('/search', protect, validate(searchProfilesSchema, 'query'), profileController.searchProfiles);
router.get('/:id', protect, profileController.getProfileById);
router.post('/get-photos', protect, profileController.getPhotos)
router.post('/blockUser', protect, profileController.blockUser)

module.exports = router;
