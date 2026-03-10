const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());

// CORS configuration for deployment
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    process.env.FRONTEND_URL // Add your deployed frontend URL here
];

app.use(cors({
    origin: function(origin, callback) {
        // Allow requests with no origin (mobile apps, Postman, etc.)
        if (!origin) return callback(null, true);
        if (allowedOrigins.indexOf(origin) === -1) {
            const msg = 'The CORS policy does not allow access from this origin.';
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
    credentials: true
}));

// Connect to MongoDB (Replace with your connection string in .env)
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ Connected to MongoDB"))
    .catch((err) => console.log("❌ DB Connection Error:", err));

const PORT = process.env.PORT || 5000;

const Video = require('./models/Video');
const History = require('./models/History');
const Like = require('./models/Like');

// ROUTE 1: Toggle save/unsave a video
app.post('/api/toggle-save-video', async (req, res) => {
    try {
        const { videoId, title, thumbnail, channelTitle } = req.body;
        
        // Check if video already exists
        const existingVideo = await Video.findOne({ videoId });
        
        if (existingVideo) {
            // If exists, delete it (unsave)
            await Video.deleteOne({ videoId });
            res.status(200).json({ message: "Video removed from saved", saved: false });
        } else {
            // If doesn't exist, save it
            const newVideo = new Video({ videoId, title, thumbnail, channelTitle });
            await newVideo.save();
            res.status(201).json({ message: "Video saved successfully", saved: true });
        }
    } catch (err) {
        res.status(500).json({ error: "Failed to toggle save video" });
    }
});

// ROUTE 2: Check if a video is saved
app.get('/api/check-saved/:videoId', async (req, res) => {
    try {
        const { videoId } = req.params;
        const video = await Video.findOne({ videoId });
        res.status(200).json({ saved: !!video });
    } catch (err) {
        res.status(500).json({ error: "Could not check video status" });
    }
});

// ROUTE 3: Fetch all saved videos (For your 'Saved Videos' page)
app.get('/api/get-videos', async (req, res) => {
    try {
        const videos = await Video.find().sort({ savedAt: -1 });
        res.status(200).json(videos);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch saved videos" });
    }
});

// ROUTE 4: Delete a saved video
app.delete('/api/delete-video/:videoId', async (req, res) => {
    try {
        const { videoId } = req.params;
        await Video.deleteOne({ videoId });
        res.status(200).json({ message: "Video deleted from saved" });
    } catch (err) {
        res.status(500).json({ error: "Failed to delete video" });
    }
});

// ============ WATCH HISTORY ROUTES ============
// Add to history (auto-track when video is watched)
app.post('/api/add-to-history', async (req, res) => {
    try {
        const { videoId, title, thumbnail, channelTitle } = req.body;
        const newHistory = new History({ videoId, title, thumbnail, channelTitle });
        await newHistory.save();
        res.status(201).json({ message: "Added to history" });
    } catch (err) {
        res.status(500).json({ error: "Failed to add to history" });
    }
});

// Get all watch history
app.get('/api/get-history', async (req, res) => {
    try {
        const history = await History.find().sort({ watchedAt: -1 }).limit(100);
        res.status(200).json(history);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch history" });
    }
});

// Clear all history
app.delete('/api/clear-history', async (req, res) => {
    try {
        await History.deleteMany({});
        res.status(200).json({ message: "History cleared" });
    } catch (err) {
        res.status(500).json({ error: "Failed to clear history" });
    }
});

// Delete single history entry
app.delete('/api/delete-history/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await History.deleteOne({ _id: id });
        res.status(200).json({ message: "History item deleted" });
    } catch (err) {
        res.status(500).json({ error: "Failed to delete history" });
    }
});

// ============ LIKE/DISLIKE ROUTES ============
// Toggle like a video
app.post('/api/toggle-like-video', async (req, res) => {
    try {
        const { videoId, title, thumbnail, channelTitle } = req.body;
        const existingLike = await Like.findOne({ videoId });
        
        if (existingLike) {
            await Like.deleteOne({ videoId });
            res.status(200).json({ message: "Video unliked", liked: false });
        } else {
            const newLike = new Like({ videoId, title, thumbnail, channelTitle });
            await newLike.save();
            res.status(201).json({ message: "Video liked", liked: true });
        }
    } catch (err) {
        res.status(500).json({ error: "Failed to toggle like" });
    }
});

// Check if video is liked
app.get('/api/check-liked/:videoId', async (req, res) => {
    try {
        const { videoId } = req.params;
        const like = await Like.findOne({ videoId });
        res.status(200).json({ liked: !!like });
    } catch (err) {
        res.status(500).json({ error: "Could not check like status" });
    }
});

// Get all liked videos
app.get('/api/get-liked-videos', async (req, res) => {
    try {
        const likes = await Like.find().sort({ likedAt: -1 });
        res.status(200).json(likes);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch liked videos" });
    }
});

// Delete a liked video
app.delete('/api/delete-like/:videoId', async (req, res) => {
    try {
        const { videoId } = req.params;
        await Like.deleteOne({ videoId });
        res.status(200).json({ message: "Like removed" });
    } catch (err) {
        res.status(500).json({ error: "Failed to remove like" });
    }
});

// Export for Vercel serverless
module.exports = app;

// For local development
if (require.main === module) {
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
}