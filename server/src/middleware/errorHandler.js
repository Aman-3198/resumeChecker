/**
 * Centralised Express error handler.
 * Never surfaces stack traces or internal details in production.
 * Never logs resume text — PII policy.
 */

const { MulterError } = require('multer');

const errorHandler = (err, req, res, next) => {
  // Safe log — no PII body values, just method + path + message
  const level = (err.statusCode || err.status || 500) >= 500 ? 'error' : 'warn';
  console[level](`[${level.toUpperCase()}] ${req.method} ${req.path}: ${err.message}`);

  // ── Multer file errors ──────────────────────────────────────────────────────
  if (err instanceof MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'File too large. Maximum 5 MB.' });
    }
    return res.status(400).json({ success: false, message: `File upload error: ${err.message}` });
  }

  // ── Mongoose validation ─────────────────────────────────────────────────────
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  // ── Mongoose duplicate key ──────────────────────────────────────────────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }

  // ── Mongoose CastError (invalid ObjectId) ──────────────────────────────────
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }

  // ── JWT errors ──────────────────────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Token expired' });
  }

  // ── CORS error ──────────────────────────────────────────────────────────────
  if (err.message?.startsWith('CORS:')) {
    return res.status(403).json({ success: false, message: err.message });
  }

  // ── SyntaxError from bad JSON body ─────────────────────────────────────────
  if (err instanceof SyntaxError && err.status === 400) {
    return res.status(400).json({ success: false, message: 'Invalid JSON body' });
  }

  // ── Default ─────────────────────────────────────────────────────────────────
  const status = err.statusCode || err.status || 500;
  const message =
    process.env.NODE_ENV === 'production' && status === 500
      ? 'Internal server error'
      : err.message || 'Internal server error';

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
