const mongoose = require('mongoose');

const astroChatSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  messages: [{
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  }],
  sessionId: { type: String, required: true },
}, { timestamps: true });

astroChatSchema.index({ user: 1, sessionId: 1 });

module.exports = mongoose.model('AstroChat', astroChatSchema);
