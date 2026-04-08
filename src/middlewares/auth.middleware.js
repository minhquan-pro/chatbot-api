const { verifyAccessToken } = require("../utils/jwt.util");

function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.error("Authentication required", 401);
  }
  const token = header.slice(7);
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email };
    return next();
  } catch {
    return res.error("Invalid or expired token", 401);
  }
}

module.exports = { authenticate };
