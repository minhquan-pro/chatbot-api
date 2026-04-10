const chatbotMessageController = require("../controllers/chatbotMessage.controller");
const { authenticate } = require("../middlewares/auth.middleware");

module.exports = (router) => {
  router.post("/chat", authenticate, chatbotMessageController.chat);
  router.get("/messages", authenticate, chatbotMessageController.getMessages);
};
