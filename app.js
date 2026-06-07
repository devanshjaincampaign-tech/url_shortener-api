// app.js
// Main server file
// Sets up Express, middleware, and routes
// This file only does setup — no business logic

require('dotenv').config();

const express    = require('express');
const pool       = require('./src/config/db');
const authRoutes = require('./src/routes/authRoutes');
const urlRoutes  = require('./src/routes/urlRoutes');
const urlController = require('./src/controllers/urlController');

const app  = express();
const PORT = process.env.PORT || 3000;


// ─────────────────────────────────────────
// GLOBAL MIDDLEWARE
// ─────────────────────────────────────────

// Parse JSON request bodies
app.use(express.json());

// Request logger — logs every request with timestamp
app.use((req, res, next) => {
  const time = new Date().toISOString().slice(11, 19);
  console.log(`[${time}] ${req.method} ${req.url}`);
  next();
});


// ─────────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────────

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({
      status:      'ok',
      environment: process.env.NODE_ENV,
      database:    'connected',
      timestamp:   new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({
      status:   'error',
      database: 'disconnected'
    });
  }
});


// ─────────────────────────────────────────
// REDIRECT ROUTE — must be at root level
// GET /:code → redirect to original URL
// This is the most important route
// It is registered before API routes so short
// codes are matched before anything else
// ─────────────────────────────────────────

app.get('/:code', urlController.redirect);
// The regex [a-zA-Z0-9]{6,10} means:
// Only alphanumeric characters
// Between 6 and 10 characters long
// This prevents random paths like /health or /api/auth
// from being captured as short codes


// ─────────────────────────────────────────
// API ROUTES
// ─────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/urls', urlRoutes);


// ─────────────────────────────────────────
// 404 HANDLER
// Catches routes that do not match anything
// Must come after all routes
// ─────────────────────────────────────────

app.use((req, res) => {
  res.status(404).json({
    error:   'Route Not Found',
    message: `${req.method} ${req.url} does not exist`,
    routes: {
      public: [
        'GET  /health',
        'GET  /:shortCode  → redirect',
        'POST /api/auth/register',
        'POST /api/auth/login',
        'POST /api/auth/refresh',
        'POST /api/auth/logout'
      ],
      protected: [
        'GET    /api/auth/me',
        'POST   /api/urls/shorten',
        'GET    /api/urls/my-links',
        'GET    /api/urls/:id/stats',
        'DELETE /api/urls/:id'
      ]
    }
  });
});


// ─────────────────────────────────────────
// ERROR HANDLER
// Catches all unhandled errors
// Must be last with 4 parameters
// ─────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  console.error('Stack:', err.stack);

  res.status(err.status || 500).json({
    error:   'Server Error',
    message: process.env.NODE_ENV === 'development'
      ? err.message
      : 'Something went wrong'
  });
});


// ─────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────

app.listen(PORT, () => {
  console.log('');
  console.log(`URL Shortener API running → http://localhost:${PORT}`);
  console.log(`Environment → ${process.env.NODE_ENV}`);
  console.log('');
  console.log('Endpoints:');
  console.log(`  GET  http://localhost:${PORT}/:shortCode  → redirect`);
  console.log(`  POST http://localhost:${PORT}/api/urls/shorten`);
  console.log(`  GET  http://localhost:${PORT}/api/urls/my-links`);
  console.log('');
});