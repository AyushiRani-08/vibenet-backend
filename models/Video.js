const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
    videoId: { type: String, required: true, unique: true }, // The ID from YouTube API
    title: { type: String, required: true },
    thumbnail: { type: String },
    channelTitle: { type: String },
    savedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Video', videoSchema);