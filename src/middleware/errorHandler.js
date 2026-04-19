const ApiError = require('../utils/ApiError');
const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors).map((e) => e.message);
    message = messages.join(', ');
  }
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue).join(', ');
    message = `Duplicate value for: ${field}`;
  }
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }
  console.error(`[ERROR] ${statusCode} - ${message}`);
  if (statusCode === 500) console.error(err.stack);
  res.status(statusCode).json({
    success: false,
    error: message,
  });
};
module.exports = errorHandler;
