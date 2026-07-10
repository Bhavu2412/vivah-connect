const { default: mongoose } = require("mongoose");

const UploadSchema = new mongoose.Schema({
    image_base64: { type: String, required: true },
    index: { type: Number, required: true, min: 0 },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  }, { timestamps: true });


module.exports = mongoose.model('UploadedFile', UploadSchema);
