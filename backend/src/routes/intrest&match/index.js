const express = require('express');
const router = express.Router();
const interestController = require('../../controllers/interest');
const { protect } = require('../../middleware/auth');
const upload = require('../../middleware/upload');
const { validate } = require('../../middleware/validate');
const { sendInterestSchema, respondInterestSchema } = require('../../validators/interest');

router.post('/', protect, interestController.getInterests);
router.post('/matches', protect, interestController.getMatches);
router.post('/send', protect, validate(sendInterestSchema), interestController.sendInterest);
router.put('/respond', protect, validate(respondInterestSchema), interestController.respondToInterest);
router.post('/favourite/add', protect, interestController.addFavourites);
router.post('/favourite/get', protect, interestController.getFavourites);

module.exports = router;