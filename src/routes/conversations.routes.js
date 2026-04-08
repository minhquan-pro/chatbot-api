const conversationsController = require("../controllers/conversations.controller");
const { authenticate } = require("../middlewares/auth.middleware");

module.exports = (router) => {
  router.get("/", authenticate, conversationsController.list);
  router.get("/dm/:peerUserId", authenticate, conversationsController.getDm);
  router.post("/dm/:peerUserId/messages", authenticate, conversationsController.postDmMessage);
  router.get("/:conversationId/messages", authenticate, conversationsController.getMessages);
  router.post("/:conversationId/messages", authenticate, conversationsController.postMessage);
};
