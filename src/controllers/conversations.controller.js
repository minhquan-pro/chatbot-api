const conversationService = require("../services/conversation.service");

const list = async (req, res, next) => {
	try {
		const data = await conversationService.listForUser(req.user.id);
		return res.success(data);
	} catch (err) {
		next(err);
	}
};

const getDm = async (req, res, next) => {
	try {
		const { peerUserId } = req.params;
		const data = await conversationService.getDmForUser(req.user.id, peerUserId);
		return res.success(data);
	} catch (err) {
		next(err);
	}
};

const postDmMessage = async (req, res, next) => {
	try {
		const { peerUserId } = req.params;
		const data = await conversationService.sendDmMessage(req.user.id, peerUserId, req.body?.content);
		return res.success(data, 201);
	} catch (err) {
		next(err);
	}
};

const postMessage = async (req, res, next) => {
	try {
		const { conversationId } = req.params;
		const data = await conversationService.sendConversationMessage(req.user.id, conversationId, req.body?.content);
		return res.success(data, 201);
	} catch (err) {
		next(err);
	}
};

const getMessages = async (req, res, next) => {
	try {
		const { conversationId } = req.params;
		const { before, limit } = req.query;
		const data = await conversationService.listMessages(req.user.id, conversationId, {
			before,
			limit,
		});
		return res.success(data);
	} catch (err) {
		next(err);
	}
};

module.exports = {
	list,
	getDm,
	postDmMessage,
	postMessage,
	getMessages,
};
