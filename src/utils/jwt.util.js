const jwt = require("jsonwebtoken");

const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not set");
  return s;
};

function jwtTtlMinutes() {
  return parseInt(process.env.JWT_TTL ?? "60", 10);
}

function refreshTtlDays() {
  return parseInt(process.env.REFRESH_TTL ?? "7", 10);
}

function signAccessToken(sub, email) {
  return jwt.sign({ sub, email, type: "access" }, secret(), {
    expiresIn: `${jwtTtlMinutes()}m`,
  });
}

function signRefreshToken(sub, email) {
  return jwt.sign({ sub, email, type: "refresh" }, secret(), {
    expiresIn: `${refreshTtlDays()}d`,
  });
}

function verifyRefreshToken(token) {
  const payload = jwt.verify(token, secret());
  if (payload.type !== "refresh") {
    const err = new Error("Invalid token type");
    err.name = "JsonWebTokenError";
    throw err;
  }
  return payload;
}

function verifyAccessToken(token) {
  const payload = jwt.verify(token, secret());
  if (payload.type !== "access") {
    const err = new Error("Invalid token type");
    err.name = "JsonWebTokenError";
    throw err;
  }
  return payload;
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  verifyAccessToken,
};
