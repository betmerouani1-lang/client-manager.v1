
const express = require('express');
const path = require('path');
const compression = require('compression');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const BUILD_PATH = path.join(__dirname, '../frontend');

// Enable gzip compression
app.use(compression());

// Serve static files with no caching
app.use(express.static(BUILD_PATH, {
    etag: false,
    lastModified: false,
    setHeaders: (res, path) => {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
    }
}));

// Runtime Configuration Endpoint
// This allows the frontend to know where the backend is
app.get('/config.js', (req, res) => {
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    const configContent = `window.APP_CONFIG = { API_URL: "${backendUrl}" };`;
    res.setHeader('Content-Type', 'application/javascript');
    res.send(configContent);
});

// Handle SPA routing - return index.html for all other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(BUILD_PATH, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🎨 Frontend server running on port ${PORT}`);
    console.log(`📂 Serving files from: ${BUILD_PATH}`);
});
