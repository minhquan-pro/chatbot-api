const authService = require("../services/auth.service");

const register = async (req, res, next) => {
  try {
    const data = await authService.register(req.body);
    return res.success(data, 201);
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const data = await authService.login(req.body);
    return res.success(data);
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const data = await authService.refresh(req.body);
    return res.success(data);
  } catch (err) {
    next(err);
  }
};

const me = async (req, res, next) => {
  try {
    const data = await authService.me(req.user.id);
    return res.success(data);
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refresh, me };
