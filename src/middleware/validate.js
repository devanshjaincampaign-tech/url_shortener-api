// src/middleware/validate.js
// Input validation middleware
// Runs before controllers
// Returns all errors at once
// Controllers can trust req.body is valid when they run

// Validate registration input
const validateRegister = (req, res, next) => {
  const { name, email, password } = req.body;
  const errors = [];

  if (!name) {
    errors.push({ field: 'name', message: 'Name is required' });
  } else if (name.trim().length < 2) {
    errors.push({ field: 'name', message: 'Name must be at least 2 characters' });
  } else if (name.trim().length > 50) {
    errors.push({ field: 'name', message: 'Name must be under 50 characters' });
  }

  if (!email) {
    errors.push({ field: 'email', message: 'Email is required' });
  } else {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailOk) {
      errors.push({ field: 'email', message: 'Email is not valid' });
    }
  }

  if (!password) {
    errors.push({ field: 'password', message: 'Password is required' });
  } else if (password.length < 8) {
    errors.push({ field: 'password', message: 'Password must be at least 8 characters' });
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation Failed', errors });
  }

  next();
};

// Validate login input
const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email) errors.push({ field: 'email', message: 'Email is required' });
  if (!password) errors.push({ field: 'password', message: 'Password is required' });

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation Failed', errors });
  }

  next();
};

// Validate URL shortening input
const validateUrl = (req, res, next) => {
  const { url } = req.body;
  const errors = [];

  if (!url) {
    errors.push({ field: 'url', message: 'URL is required' });
  } else {
    // Check if it is a valid URL format
    try {
      new URL(url);
      // Check protocol — only http and https allowed
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        errors.push({ field: 'url', message: 'URL must start with http or https' });
      }
    } catch {
      errors.push({ field: 'url', message: 'URL is not valid' });
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation Failed', errors });
  }

  next();
};

module.exports = { validateRegister, validateLogin, validateUrl };