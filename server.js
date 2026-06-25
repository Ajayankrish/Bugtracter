const express = require('express');
const path = require('path');
const bugsRouter = require('./routes/bugs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware for parsing JSON requests
app.use(express.json());

// Serve static assets from public folder
app.use(express.static(path.join(__dirname, 'public')));

// Register bug tracker API routes
app.use('/api/bugs', bugsRouter);

// Catch-all route to serve the Single Page App frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Listen on configured port, skipping if we're in a Jest test environment
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Bug Tracker Server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;
