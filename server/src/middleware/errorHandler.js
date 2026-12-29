// Returns JSON for unknown API routes
export function notFoundHandler(req, res) {
  res.status(404).json({
    ok: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// Catches unexpected errors and avoids leaking stack traces or internals in production
export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  const isProduction = process.env.NODE_ENV === "production";

  let message = "Internal server error.";
  if (err.type === "entity.parse.failed") {
    message = "Invalid JSON in request body.";
  } else if (err.type === "entity.too.large") {
    message = "Request payload is too large.";
  } else if (statusCode < 500) {
    message = err.message || "Bad request.";
  } else if (!isProduction && err.message) {
    message = err.message;
  }

  if (!isProduction && statusCode >= 500) {
    console.error("[Server Error]", err);
  }

  res.status(statusCode).json({
    ok: false,
    error: message,
  });
}
