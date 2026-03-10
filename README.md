# VibeNet - Backend API

Backend server for VibeNet video streaming platform built with Node.js, Express, and MongoDB.

## Features
- Video save/unsave functionality
- Watch history tracking
- Like/unlike videos
- MongoDB integration

## Tech Stack
- **Node.js** & **Express.js**
- **MongoDB** (Database)
- **Mongoose** (ODM)
- **CORS** enabled

## Environment Variables

Create a `.env` file in the root directory:

```env
MONGO_URI=your_mongodb_connection_string
PORT=5000
```

## Installation

```bash
npm install
```

## Run Locally

```bash
npm start
# or for development
nodemon index.js
```

## API Endpoints

### Saved Videos
- `POST /api/toggle-save-video` - Save/unsave a video
- `GET /api/check-saved/:videoId` - Check if video is saved
- `GET /api/get-videos` - Get all saved videos
- `DELETE /api/delete-video/:videoId` - Delete saved video

### Watch History
- `POST /api/add-to-history` - Add video to history
- `GET /api/get-history` - Get watch history
- `DELETE /api/clear-history` - Clear all history
- `DELETE /api/delete-history/:id` - Delete history item

### Liked Videos
- `POST /api/toggle-like-video` - Like/unlike a video
- `GET /api/check-liked/:videoId` - Check if video is liked
- `GET /api/get-liked-videos` - Get all liked videos
- `DELETE /api/delete-like/:videoId` - Remove like

## Deployment

### Deploy to Render:
1. Push code to GitHub
2. Connect GitHub repo to Render
3. Add environment variables in Render dashboard
4. Deploy!

## License
MIT
