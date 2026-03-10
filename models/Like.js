const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema({
    videoId: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    thumbnail: { type: String },
    channelTitle: { type: String },
    likedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Like', likeSchema);
