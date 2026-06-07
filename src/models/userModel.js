// src/models/userModel.js
// All database queries related to users
// This file knows nothing about HTTP requests or responses
// It only knows how to read and write user data

const pool = require('../config/db');

// Find a user by their email address
// Returns the full user record including password hash
// Used during login to verify credentials
const findByEmail = async (email) => {
  const result = await pool.query(
    'SELECT * FROM users WHERE email = $1',
    [email]
  );
  return result.rows[0] || null;
};

// Find a user by their ID
// Returns user without password for safety
// Used for profile and token verification
const findById = async (id) => {
  const result = await pool.query(
    'SELECT id, name, email, created_at FROM users WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
};

// Check if an email is already registered
// Returns true if taken, false if available
// Used during registration to prevent duplicates
const emailExists = async (email) => {
  const result = await pool.query(
    'SELECT id FROM users WHERE email = $1',
    [email]
  );
  return result.rows.length > 0;
};

// Create a new user record
// Password must already be hashed before calling this
// Returns the new user without password
const create = async (name, email, hashedPassword) => {
  const result = await pool.query(
    `INSERT INTO users (name, email, password)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at`,
    [name, email, hashedPassword]
  );
  return result.rows[0];
};

// Save a refresh token to the database
// Stored so we can delete it on logout
const saveRefreshToken = async (userId, token) => {
  const expires = new Date();
  expires.setDate(expires.getDate() + 7);
  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, token, expires]
  );
};

// Find a refresh token that is valid and not expired
// Used during token refresh to verify the token exists
const findRefreshToken = async (token, userId) => {
  const result = await pool.query(
    `SELECT * FROM refresh_tokens
     WHERE  token    = $1
     AND    user_id  = $2
     AND    expires_at > NOW()`,
    [token, userId]
  );
  return result.rows[0] || null;
};

// Delete a refresh token
// Called during logout to invalidate the token
const deleteRefreshToken = async (token) => {
  await pool.query(
    'DELETE FROM refresh_tokens WHERE token = $1',
    [token]
  );
};

module.exports = {
  findByEmail,
  findById,
  emailExists,
  create,
  saveRefreshToken,
  findRefreshToken,
  deleteRefreshToken
};