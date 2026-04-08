const prisma = require("../libs/prisma");
const AppError = require("../utils/appError");
const { hashPassword, comparePassword } = require("../utils/password.util");
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require("../utils/jwt.util");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class AuthService {
  validateCredentials(email, password) {
    if (!email || !password) {
      throw new AppError("Invalid email or password", 400);
    }
    if (typeof email !== "string" || typeof password !== "string") {
      throw new AppError("Invalid email or password", 400);
    }
    if (!EMAIL_RE.test(email.trim())) {
      throw new AppError("Invalid email or password", 400);
    }
    if (password.length < 6) {
      throw new AppError("Invalid email or password", 400);
    }
  }

  issueTokens(user) {
    return {
      access_token: signAccessToken(user.id, user.email),
      refresh_token: signRefreshToken(user.id, user.email),
    };
  }

  async register({ email, password }) {
    const e = String(email).trim().toLowerCase();
    this.validateCredentials(e, password);
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email: e, passwordHash },
    });
    return this.issueTokens(user);
  }

  async login({ email, password }) {
    const e = String(email).trim().toLowerCase();
    this.validateCredentials(e, password);
    const user = await prisma.user.findUnique({ where: { email: e } });
    if (!user || !(await comparePassword(password, user.passwordHash))) {
      throw new AppError("Invalid email or password", 401);
    }
    return this.issueTokens(user);
  }

  async refresh({ refresh_token }) {
    if (!refresh_token || typeof refresh_token !== "string") {
      throw new AppError("refresh_token required", 400);
    }
    const payload = verifyRefreshToken(refresh_token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      throw new AppError("Invalid refresh token", 401);
    }
    return this.issueTokens(user);
  }

  async me(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!user) {
      throw new AppError("User not found", 404);
    }
    return user;
  }
}

module.exports = new AuthService();
