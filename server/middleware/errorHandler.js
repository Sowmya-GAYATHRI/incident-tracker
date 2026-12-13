const errorHandler = (err, req, res, next) => {
  console.error(err.message);

  // Handle specific error types first, regardless of NODE_ENV
  if (err && (err.name === 'ValidationError' || err.name === 'CastError')) {
    return res.status(400).json({ message: err.message || 'Validation failed' });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({ message: 'Duplicate key value must be unique' });
  }

  const status = err?.statusCode || 500;

  // In production, do not leak internal messages for 500 responses
  if (process.env.NODE_ENV === 'production' && status === 500) {
    return res.status(500).json({ message: 'Internal server error' });
  }

  res.status(status).json({ message: err?.message || 'Server error' });
};

module.exports = errorHandler;