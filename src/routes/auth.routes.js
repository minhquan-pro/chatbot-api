const authController = require("../controllers/auth.controller");
const { authenticate } = require("../middlewares/auth.middleware");

module.exports = (router) => {
  router.post("/register", authController.register);
  router.post("/login", authController.login);
  router.post("/refresh", authController.refresh);
  router.get("/me", authenticate, authController.me);
};
