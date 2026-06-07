// src/controllers/urlController.js
// URL shortener controller — no Redis version
// Hits PostgreSQL directly on every redirect
// Works perfectly for portfolio projects

require('dotenv').config();
const UrlModel     = require('../models/urlModel');
const generateCode = require('../utils/generateCode');


// POST /api/urls/shorten
const shorten = async (req, res) => {
  try {
    const { url }  = req.body;
    const userId   = req.user.userId;

    // Generate unique short code
    let shortCode;
    let attempts = 0;

    do {
      shortCode = generateCode();
      attempts++;
      if (attempts > 10) {
        return res.status(500).json({
          error:   'Server Error',
          message: 'Could not generate a unique short code. Try again.'
        });
      }
    } while (await UrlModel.shortCodeExists(shortCode));

    // Save to database
    const newUrl = await UrlModel.create(url, shortCode, userId);

    const shortUrl = `${process.env.BASE_URL}/${shortCode}`;

    res.status(201).json({
      message:     'URL shortened successfully',
      originalUrl: newUrl.original_url,
      shortUrl:    shortUrl,
      shortCode:   newUrl.short_code,
      clickCount:  newUrl.click_count,
      createdAt:   newUrl.created_at
    });

  } catch (err) {
    console.error('Shorten error:', err.message);
    res.status(500).json({ error: 'Could not shorten URL' });
  }
};


// GET /:code
// Redirect to original URL
// Queries PostgreSQL directly — no cache
const redirect = async (req, res) => {
  try {
    const { code } = req.params;

    // Validate code format
    const validCode = /^[a-zA-Z0-9]{4,20}$/.test(code);
    if (!validCode) {
      return res.status(404).json({
        error:   'Not Found',
        message: 'Invalid short code'
      });
    }

    // Query database directly
    const urlRecord = await UrlModel.findByShortCode(code);

    if (!urlRecord) {
      return res.status(404).json({
        error:   'Not Found',
        message: `No URL found for code: ${code}`
      });
    }

    // Increment click count
    await UrlModel.incrementClickCount(code);

    // Redirect to original URL
    res.redirect(302, urlRecord.original_url);

  } catch (err) {
    console.error('Redirect error:', err.message);
    res.status(500).json({ error: 'Could not process redirect' });
  }
};


// GET /api/urls/my-links
const getMyLinks = async (req, res) => {
  try {
    const userId = req.user.userId;
    const urls   = await UrlModel.getByUserId(userId);

    const baseUrl = process.env.BASE_URL;
    const urlsWithShortUrl = urls.map(u => ({
      ...u,
      shortUrl: `${baseUrl}/${u.short_code}`
    }));

    res.status(200).json({
      count: urls.length,
      urls:  urlsWithShortUrl
    });

  } catch (err) {
    console.error('Get my links error:', err.message);
    res.status(500).json({ error: 'Could not fetch your links' });
  }
};


// GET /api/urls/:id/stats
const getStats = async (req, res) => {
  try {
    const userId = req.user.userId;
    const id     = parseInt(req.params.id);

    if (isNaN(id)) {
      return res.status(400).json({
        error:   'Bad Request',
        message: 'ID must be a number'
      });
    }

    const urlRecord = await UrlModel.getByIdAndUserId(id, userId);

    if (!urlRecord) {
      return res.status(404).json({
        error:   'Not Found',
        message: 'URL not found or you do not have permission to view it'
      });
    }

    res.status(200).json({
      url: {
        ...urlRecord,
        shortUrl: `${process.env.BASE_URL}/${urlRecord.short_code}`
      }
    });

  } catch (err) {
    console.error('Get stats error:', err.message);
    res.status(500).json({ error: 'Could not fetch stats' });
  }
};


// DELETE /api/urls/:id
const deleteUrl = async (req, res) => {
  try {
    const userId = req.user.userId;
    const id     = parseInt(req.params.id);

    if (isNaN(id)) {
      return res.status(400).json({
        error:   'Bad Request',
        message: 'ID must be a number'
      });
    }

    const deleted = await UrlModel.deleteByIdAndUserId(id, userId);

    if (!deleted) {
      return res.status(404).json({
        error:   'Not Found',
        message: 'URL not found or you do not have permission to delete it'
      });
    }

    res.status(200).json({
      message:    'URL deleted successfully',
      deletedUrl: {
        id:          deleted.id,
        shortCode:   deleted.short_code,
        originalUrl: deleted.original_url
      }
    });

  } catch (err) {
    console.error('Delete URL error:', err.message);
    res.status(500).json({ error: 'Could not delete URL' });
  }
};


module.exports = {
  shorten,
  redirect,
  getMyLinks,
  getStats,
  deleteUrl
};