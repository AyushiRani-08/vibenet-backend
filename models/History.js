const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
    videoId: { type: String, required: true },
    title: { type: String, required: true },
    thumbnail: { type: String },
    channelTitle: { type: String },
    watchedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('History', historySchema);
