export function notFoundHandler(req, res) {
  res.status(404).json({
    error: "Not Found",
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

export function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const message = status >= 500 ? "Internal server error." : err.message;

  if (status >= 500) {
    console.error("[API Error]", err.message);
  }

  res.status(status).json({
    error: err.code || (status >= 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR"),
    message,
  });
}
