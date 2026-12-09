class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

function notFoundHandler(req, res) {
  res.status(404).json({ detail: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ detail: err.message });
  }
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(400).json({ detail: `Duplicate value for ${field}` });
  }
  if (err && err.name === 'ValidationError') {
    const msg = Object.values(err.errors || {}).map((e) => e.message).join('; ');
    return res.status(400).json({ detail: msg || 'Validation error' });
  }
  console.error('[ERROR]', err);
  return res.status(500).json({ detail: err.message || 'Internal server error' });
}

module.exports = { ApiError, asyncHandler, notFoundHandler, errorHandler };
