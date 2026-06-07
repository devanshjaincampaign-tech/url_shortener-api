// src/controllers/authController.js
// Handles register, login, token refresh, logout, and profile
// Uses UserModel for all database operations
// Never touches database directly

require('dotenv').config();
const bcrypt    = require('bcrypt');
const jwt       = require('jsonwebtoken');
const UserModel = require('../models/userModel');

// Helper: create short-lived access token (15 min)
const createAccessToken = (userId, email) => {
  return jwt.sign(
    { userId, email, type: 'access' },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m' }
  );
};

// Helper: create long-lived refresh token (7 days)
const createRefreshToken = (userId) => {
  return jwt.sign(
    { userId, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );
};


// POST /api/auth/register
// Creates a new user account
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if email is already registered
    const taken = await UserModel.emailExists(email.toLowerCase().trim());
    if (taken) {
      return res.status(409).json({
        error:   'Conflict',
        message: 'An account with this email already exists'
      });
    }

    // Hash password with bcrypt
    const rounds         = parseInt(process.env.BCRYPT_ROUNDS) || 12;
    const hashedPassword = await bcrypt.hash(password, rounds);

    // Save user to database
    const user = await UserModel.create(
      name.trim(),
      email.toLowerCase().trim(),
      hashedPassword
    );

    // Create tokens
    const accessToken  = createAccessToken(user.id, user.email);
    const refreshToken = createRefreshToken(user.id);

    // Save refresh token so we can invalidate on logout
    await UserModel.saveRefreshToken(user.id, refreshToken);

    res.status(201).json({
      message: 'Account created successfully',
      user: {
        id:        user.id,
        name:      user.name,
        email:     user.email,
        createdAt: user.created_at
      },
      tokens: {
        accessToken,
        refreshToken,
        accessExpiresIn: '15 minutes'
      }
    });

  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
};


// POST /api/auth/login
// Authenticates user and returns tokens
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await UserModel.findByEmail(email.toLowerCase().trim());

    // Use the same message for both wrong email and wrong password
    // This prevents attackers from discovering valid emails
    if (!user) {
      return res.status(401).json({
        error:   'Invalid Credentials',
        message: 'Email or password is incorrect'
      });
    }

    // Compare provided password with stored hash
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({
        error:   'Invalid Credentials',
        message: 'Email or password is incorrect'
      });
    }

    // Create new tokens
    const accessToken  = createAccessToken(user.id, user.email);
    const refreshToken = createRefreshToken(user.id);

    // Save new refresh token
    await UserModel.saveRefreshToken(user.id, refreshToken);

    res.status(200).json({
      message: 'Login successful',
      user: {
        id:    user.id,
        name:  user.name,
        email: user.email
      },
      tokens: {
        accessToken,
        refreshToken,
        accessExpiresIn: '15 minutes'
      }
    });

  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
};


// POST /api/auth/refresh
// Issues a new access token using a valid refresh token
const refresh = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return res.status(400).json({
        error:   'Bad Request',
        message: 'Refresh token is required'
      });
    }

    // Verify the refresh token signature and expiry
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch {
      return res.status(401).json({
        error:   'Invalid Token',
        message: 'Refresh token is invalid or expired'
      });
    }

    // Check that token exists in database
    // If user logged out, token is deleted and this fails
    const stored = await UserModel.findRefreshToken(token, decoded.userId);
    if (!stored) {
      return res.status(401).json({
        error:   'Invalid Token',
        message: 'Refresh token not found. Please log in again.'
      });
    }

    // Get user details for the new token payload
    const user = await UserModel.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        error:   'Unauthorized',
        message: 'User account no longer exists'
      });
    }

    // Issue new access token only
    // Refresh token stays the same until it expires
    const newAccessToken = createAccessToken(user.id, user.email);

    res.status(200).json({
      message:         'Token refreshed',
      accessToken:     newAccessToken,
      accessExpiresIn: '15 minutes'
    });

  } catch (err) {
    console.error('Refresh error:', err.message);
    res.status(500).json({ error: 'Could not refresh token' });
  }
};


// POST /api/auth/logout
// Deletes refresh token so it cannot be used again
const logout = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return res.status(400).json({
        error:   'Bad Request',
        message: 'Refresh token is required'
      });
    }

    await UserModel.deleteRefreshToken(token);

    res.status(200).json({ message: 'Logged out successfully' });

  } catch (err) {
    console.error('Logout error:', err.message);
    res.status(500).json({ error: 'Logout failed' });
  }
};


// GET /api/auth/me
// Returns the profile of the currently logged in user
// Protected — requires valid access token
const getMe = async (req, res) => {
  try {
    // req.user was set by auth middleware
    const user = await UserModel.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        error:   'Not Found',
        message: 'User not found'
      });
    }

    res.status(200).json({ user });

  } catch (err) {
    console.error('GetMe error:', err.message);
    res.status(500).json({ error: 'Could not fetch profile' });
  }
};

module.exports = { register, login, refresh, logout, getMe };