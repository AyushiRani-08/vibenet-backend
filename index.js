const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config({ override: true });

const app = express();
app.use(express.json());

// Allow all origins during development
app.use(cors({
    origin: true,
    credentials: true
}));

const PORT = process.env.PORT || 5000;

const Video = require('./models/Video');
const History = require('./models/History');
const Like = require('./models/Like');

// ROUTE 1: Toggle save/unsave a video
app.post('/api/toggle-save-video', async (req, res) => {
    try {
        const { videoId, title, thumbnail, channelTitle } = req.body;
        if (!videoId) return res.status(400).json({ error: "videoId is required" });

        const existingVideo = await Video.findOne({ videoId });

        if (existingVideo) {
            await Video.deleteOne({ videoId });
            res.status(200).json({ message: "Video removed from saved", saved: false });
        } else {
            const newVideo = new Video({
                videoId,
                title: title || `Video ${videoId}`,
                thumbnail: thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
                channelTitle: channelTitle || 'YouTube Channel'
            });
            await newVideo.save();
            res.status(201).json({ message: "Video saved successfully", saved: true });
        }
    } catch (err) {
        console.error("Error in toggle-save-video:", err);
        res.status(500).json({ error: "Failed to toggle save video", details: err.message });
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

// ROUTE 3: Fetch all saved videos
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
app.post('/api/add-to-history', async (req, res) => {
    try {
        const { videoId, title, thumbnail, channelTitle } = req.body;
        if (!videoId) return res.status(400).json({ error: "videoId is required" });
        const newHistory = new History({
            videoId,
            title: title || `Video ${videoId}`,
            thumbnail: thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            channelTitle: channelTitle || 'YouTube Channel'
        });
        await newHistory.save();
        res.status(201).json({ message: "Added to history" });
    } catch (err) {
        console.error("Error in add-to-history:", err);
        res.status(500).json({ error: "Failed to add to history", details: err.message });
    }
});

app.get('/api/get-history', async (req, res) => {
    try {
        const history = await History.find().sort({ watchedAt: -1 }).limit(100);
        res.status(200).json(history);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch history" });
    }
});

app.delete('/api/clear-history', async (req, res) => {
    try {
        await History.deleteMany({});
        res.status(200).json({ message: "History cleared" });
    } catch (err) {
        res.status(500).json({ error: "Failed to clear history" });
    }
});

app.delete('/api/delete-history/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await History.deleteOne({ _id: id });
        res.status(200).json({ message: "History item deleted" });
    } catch (err) {
        res.status(500).json({ error: "Failed to delete history" });
    }
});

// ============ DASHBOARD STATS ROUTE ============
app.get('/api/get-stats', async (req, res) => {
    try {
        const [likeCount, saveCount, historyDocs] = await Promise.all([
            Like.countDocuments(),
            Video.countDocuments(),
            History.find().sort({ watchedAt: -1 }).limit(200),
        ]);

        // Category frequency from history
        const categoryMap = {};
        historyDocs.forEach(h => {
            const cat = h.channelTitle || 'Unknown';
            categoryMap[cat] = (categoryMap[cat] || 0) + 1;
        });
        const topChannels = Object.entries(categoryMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([name, count]) => ({ name, count }));

        // Watch activity by day of week (last 200 entries)
        const dayMap = { Sun:0, Mon:0, Tue:0, Wed:0, Thu:0, Fri:0, Sat:0 };
        const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        historyDocs.forEach(h => {
            const d = new Date(h.watchedAt);
            dayMap[days[d.getDay()]]++;
        });
        const activityByDay = days.map(d => ({ day: d, count: dayMap[d] }));

        // Most active day
        const mostActiveDay = activityByDay.reduce((a, b) => a.count > b.count ? a : b, { day: 'N/A', count: 0 });

        // Recent liked videos (last 3)
        const recentLiked = await Like.find().sort({ likedAt: -1 }).limit(3);

        res.json({
            totalLiked: likeCount,
            totalSaved: saveCount,
            totalWatched: historyDocs.length,
            topChannels,
            activityByDay,
            mostActiveDay: mostActiveDay.day,
            recentLiked,
        });
    } catch (err) {
        console.error('Stats error:', err);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

// ============ LIKE/DISLIKE ROUTES ============
app.post('/api/toggle-like-video', async (req, res) => {
    try {
        const { videoId, title, thumbnail, channelTitle } = req.body;
        if (!videoId) return res.status(400).json({ error: "videoId is required" });

        const existingLike = await Like.findOne({ videoId });

        if (existingLike) {
            await Like.deleteOne({ videoId });
            res.status(200).json({ message: "Video unliked", liked: false });
        } else {
            const newLike = new Like({
                videoId,
                title: title || `Video ${videoId}`,
                thumbnail: thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
                channelTitle: channelTitle || 'YouTube Channel'
            });
            await newLike.save();
            res.status(201).json({ message: "Video liked", liked: true });
        }
    } catch (err) {
        console.error("Error in toggle-like-video:", err);
        res.status(500).json({ error: "Failed to toggle like", details: err.message });
    }
});

app.get('/api/check-liked/:videoId', async (req, res) => {
    try {
        const { videoId } = req.params;
        const like = await Like.findOne({ videoId });
        res.status(200).json({ liked: !!like });
    } catch (err) {
        res.status(500).json({ error: "Could not check like status" });
    }
});

app.get('/api/get-liked-videos', async (req, res) => {
    try {
        const likes = await Like.find().sort({ likedAt: -1 });
        res.status(200).json(likes);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch liked videos" });
    }
});

app.delete('/api/delete-like/:videoId', async (req, res) => {
    try {
        const { videoId } = req.params;
        await Like.deleteOne({ videoId });
        res.status(200).json({ message: "Like removed" });
    } catch (err) {
        res.status(500).json({ error: "Failed to remove like" });
    }
});

// Connect to MongoDB FIRST, then start server
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/VibeNet';

mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
    .then(() => {
        console.log("✅ Connected to MongoDB:", mongoUri);
        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error("❌ MongoDB connection failed:", err.message);
        console.log("🔄 Trying local fallback: mongodb://127.0.0.1:27017/VibeNet");
        mongoose.connect('mongodb://127.0.0.1:27017/VibeNet', { serverSelectionTimeoutMS: 5000 })
            .then(() => {
                console.log("✅ Connected to Local MongoDB!");
                app.listen(PORT, () => {
                    console.log(`🚀 Server running on port ${PORT}`);
                });
            })
            .catch((localErr) => {
                console.error("❌ Could not connect to any MongoDB:", localErr.message);
                process.exit(1);
            });
    });

// Export for Vercel serverless
module.exports = app;