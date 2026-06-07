// src/middleware/auth.js
// JWT verification middleware
// Runs before any protected route
// Attaches req.user if token is valid
// Returns 401 if token is missing, expired, or invalid

require('dotenv').config();
const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {

  // Token comes in Authorization header
  // Format: "Bearer <token>"
  const authHeader = req.headers['authorization'];

  if (!authHeader) {
    return res.status(401).json({
      error:   'Unauthorized',
      message: 'No token provided. Please log in.'
    });
  }

  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error:   'Unauthorized',
      message: 'Token format must be: Bearer <token>'
    });
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      error:   'Unauthorized',
      message: 'Token is empty'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    // Attach decoded payload to request
    // Available in all controllers after this middleware
    req.user = {
      userId: decoded.userId,
      email:  decoded.email
    };

    next();

  } catch (err) {

    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error:   'Token Expired',
        message: 'Your session has expired. Please log in again.'
      });
    }

    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error:   'Invalid Token',
        message: 'Token is invalid or has been tampered with'
      });
    }

    return res.status(401).json({
      error:   'Unauthorized',
      message: 'Could not verify token'
    });
  }
};

// Optional auth — does not fail if no token
// Used for the redirect endpoint where anonymous
// users should still be able to use short links
// but if logged in we might track their session
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = { userId: decoded.userId, email: decoded.email };
  } catch {
    req.user = null;
  }

  next();
};

module.exports = { auth, optionalAuth };