const usersController = require("../controllers/users.controller");
const { authenticate } = require("../middlewares/auth.middleware");

module.exports = (router) => {
  router.get("/", authenticate, usersController.list);
};
