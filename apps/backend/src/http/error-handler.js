function errorHandler(error, _req, res, _next) {
  const statusCode = error.statusCode || error.status || 500;
  const message = statusCode >= 500 ? 'Internal Server Error' : error.message || 'Request failed';
  const payload = { error: message };

  if (statusCode < 500 && error.code) {
    payload.code = error.code;
  }

  if (statusCode < 500 && error.details) {
    payload.details = error.details;
  }

  res.status(statusCode).json(payload);
}

module.exports = {
  errorHandler,
};
