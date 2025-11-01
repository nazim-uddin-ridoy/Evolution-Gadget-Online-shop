const express = require('express');
const app = express();

console.log('1. Starting server setup...');

// Basic middleware for debugging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

console.log('2. Adding test route...');

// Test route
app.get('/test', (req, res) => {
    console.log('3. Test route hit');
    res.json({ status: 'ok', message: 'Server is working!' });
});

console.log('4. About to start listening...');

// Start server with error handling
const server = app.listen(3001, () => {
    console.log('5. Server is running on port 3001');
})
.on('error', (error) => {
    console.error('Server error:', error);
    process.exit(1);
});

// Handle process termination
process.on('SIGTERM', () => {
    console.log('Received SIGTERM. Closing server...');
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});