function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Endpoint '${req.method} ${req.originalUrl}' not found. Check /api/health or API documentation.`,
  });
}

function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  if (status >= 500) {
    console.error('[server] Error:', err);
  }
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
}

module.exports = {
  asyncHandler,
  notFoundHandler,
  errorHandler,
};
