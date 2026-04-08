const AppError = require("../utils/appError");

function errorMiddleware(err, _req, res, _next) {
  if (res.headersSent) {
    return;
  }

  if (err.code === "P2002") {
    return res.error("Email already registered", 409);
  }

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.error("Invalid or expired token", 401);
  }

  const status = err instanceof AppError ? err.statusCode : err.statusCode || 500;
  const message =
    status === 500 && process.env.NODE_ENV === "production"
      ? "Internal Server Error"
      : err.message || "Internal Server Error";

  return res.error(message, status);
}

module.exports = errorMiddleware;
