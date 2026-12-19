const errorHandler = (err, req, res, next) => {
  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ success: false, message: messages.join(', ') });
  }

  // Duplicate key error (code 11000) – e.g., duplicate stylist+date+timeSlot
  if (err.code === 11000) {
    // Try to extract which field caused the conflict
    const field = Object.keys(err.keyValue || {})[0] || 'unknown';
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }

  // CastError – invalid ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }

  // Default error handling
  console.error('Error:', err);
  return res.status(500).json({ success: false, message: 'Server error' });
};

module.exports = errorHandler;