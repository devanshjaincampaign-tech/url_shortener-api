// src/routes/urlRoutes.js
// URL route definitions
//
// Important: the redirect route is at the top-level app
// not inside this router, because it uses /:code directly
// without any prefix. That is handled in app.js.
//
// All routes here are under /api/urls

const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/urlController');
const { auth }   = require('../middleware/auth');
const { validateUrl } = require('../middleware/validate');
const { shortenLimiter } = require('../middleware/rateLimiter');

// POST /api/urls/shorten
// Protected + rate limited + validated
router.post('/shorten', auth, shortenLimiter, validateUrl, controller.shorten);

// GET /api/urls/my-links
// Get all links for logged in user
// Must come before /:id to prevent "my-links" being captured as an id
router.get('/my-links', auth, controller.getMyLinks);

// GET /api/urls/:id/stats
// Get stats for a specific link
router.get('/:id/stats', auth, controller.getStats);

// DELETE /api/urls/:id
// Delete a link
router.delete('/:id', auth, controller.deleteUrl);

module.exports = router;