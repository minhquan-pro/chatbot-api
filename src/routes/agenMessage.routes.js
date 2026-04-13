const agentMessageController = require("../controllers/agentMessage.controller");
const { authenticate } = require("../middlewares/auth.middleware");

module.exports = (router) => {
  router.post("/chat", authenticate, agentMessageController.chat);
  router.get("/messages", authenticate, agentMessageController.getMessages);
};
