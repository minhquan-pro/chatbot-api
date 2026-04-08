const userService = require("../services/user.service");

const list = async (req, res, next) => {
  try {
    const data = await userService.listOthers(req.user.id);
    return res.success(data);
  } catch (err) {
    next(err);
  }
};

module.exports = { list };
