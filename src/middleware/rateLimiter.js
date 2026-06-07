// src/middleware/rateLimiter.js
// In-memory rate limiter — no Redis needed
//
// Uses a JavaScript Map to track request counts.
// Resets when the server restarts.
// Good enough for development and portfolio projects.

const requestCounts = new Map();

const createRateLimiter = (maxRequests, windowSeconds) => {
  return (req, res, next) => {
    const ip  = req.ip || req.connection.remoteAddress;
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const windowMs = windowSeconds * 1000;

    if (!requestCounts.has(key)) {
      requestCounts.set(key, { count: 1, startTime: now });
      return next();
    }

    const record = requestCounts.get(key);

    // Reset window if time has passed
    if (now - record.startTime > windowMs) {
      requestCounts.set(key, { count: 1, startTime: now });
      return next();
    }

    // Increment count
    record.count += 1;

    if (record.count > maxRequests) {
      const retryAfter = Math.ceil(
        (windowMs - (now - record.startTime)) / 1000
      );

      res.setHeader('Retry-After', retryAfter);

      return res.status(429).json({
        error:      'Too Many Requests',
        message:    `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
        retryAfter: retryAfter
      });
    }

    next();
  };
};

const shortenLimiter = createRateLimiter(10, 60);
const authLimiter    = createRateLimiter(5, 900);

module.exports = { shortenLimiter, authLimiter };