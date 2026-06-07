// src/routes/authRoutes.js
// Auth route definitions
// Connects URLs to controller functions
// No logic here — just routing

const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/authController');
const { auth }   = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');

// Public routes — no token needed
// authLimiter prevents brute force on these endpoints
router.post('/register', authLimiter, validateRegister, controller.register);
router.post('/login',    authLimiter, validateLogin,    controller.login);
router.post('/refresh',                                  controller.refresh);
router.post('/logout',                                   controller.logout);

// Protected route — token required
router.get('/me', auth, controller.getMe);

module.exports = router;