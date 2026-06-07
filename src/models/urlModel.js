// src/models/urlModel.js
// All database queries related to URLs
// This is the heart of the application

const pool = require('../config/db');

// Create a new shortened URL
// short_code must be unique — enforced by DB constraint
// user_id is nullable for anonymous shortening
const create = async (originalUrl, shortCode, userId = null) => {
  const result = await pool.query(
    `INSERT INTO urls (original_url, short_code, user_id)
     VALUES ($1, $2, $3)
     RETURNING id, original_url, short_code, user_id, click_count, created_at`,
    [originalUrl, shortCode, userId]
  );
  return result.rows[0];
};

// Find a URL by its short code
// This is the most frequently called query in the app
// It runs on every single redirect request
// That is why we cache the result in Redis
const findByShortCode = async (shortCode) => {
  const result = await pool.query(
    'SELECT * FROM urls WHERE short_code = $1',
    [shortCode]
  );
  return result.rows[0] || null;
};

// Check if a short code already exists
// Used before creating to ensure uniqueness
// In practice nanoid makes collisions extremely rare
// but we check anyway for correctness
const shortCodeExists = async (shortCode) => {
  const result = await pool.query(
    'SELECT id FROM urls WHERE short_code = $1',
    [shortCode]
  );
  return result.rows.length > 0;
};

// Increment click count and update last_clicked timestamp
// Called every time someone uses a short link
// We use RETURNING to get the updated values back
const incrementClickCount = async (shortCode) => {
  const result = await pool.query(
    `UPDATE urls
     SET    click_count  = click_count + 1,
            last_clicked = NOW()
     WHERE  short_code   = $1
     RETURNING id, click_count, last_clicked`,
    [shortCode]
  );
  return result.rows[0];
};

// Get all URLs created by a specific user
// Returns most recently created first
// We show the user their complete link history
const getByUserId = async (userId) => {
  const result = await pool.query(
    `SELECT   id, original_url, short_code,
              click_count, created_at, last_clicked
     FROM     urls
     WHERE    user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );
  return result.rows;
};

// Get a specific URL that belongs to a specific user
// The user_id check prevents users from accessing
// other users' link details
const getByIdAndUserId = async (id, userId) => {
  const result = await pool.query(
    `SELECT id, original_url, short_code, click_count, created_at, last_clicked
     FROM   urls
     WHERE  id      = $1
     AND    user_id = $2`,
    [id, userId]
  );
  return result.rows[0] || null;
};

// Delete a URL
// The user_id check ensures users can only
// delete their own links
const deleteByIdAndUserId = async (id, userId) => {
  const result = await pool.query(
    `DELETE FROM urls
     WHERE  id      = $1
     AND    user_id = $2
     RETURNING id, short_code, original_url`,
    [id, userId]
  );
  return result.rows[0] || null;
};

// Get the total number of URLs in the system
// Used for a simple stats endpoint
const getTotalCount = async () => {
  const result = await pool.query('SELECT COUNT(*) FROM urls');
  return parseInt(result.rows[0].count);
};

module.exports = {
  create,
  findByShortCode,
  shortCodeExists,
  incrementClickCount,
  getByUserId,
  getByIdAndUserId,
  deleteByIdAndUserId,
  getTotalCount
};