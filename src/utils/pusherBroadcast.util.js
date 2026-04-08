const pusher = require("../libs/pusher");

/** Khớp với ChatPage: channel.bind('message:created', ...) */
const EVENT = "message:created";

function channelName(conversationId) {
	return `conversation-${conversationId}`;
}

/** Payload trung lập (có senderId) để client tự gán role theo user đang đăng nhập */
function toRealtimePayload(message) {
	const createdAt =
		message.createdAt instanceof Date
			? message.createdAt.toISOString()
			: String(message.createdAt);

	return {
		id: message.id,
		text: message.content,
		senderId: message.senderId,
		senderName: message.sender?.email ?? "Unknown",
		createdAt,
	};
}

async function broadcastNewMessage(conversationId, message) {
	if (!conversationId || !message?.id) return;
	try {
		await pusher.trigger(channelName(conversationId), EVENT, toRealtimePayload(message));
	} catch (err) {
		console.error("Pusher broadcast failed:", err.message);
	}
}

module.exports = {
	broadcastNewMessage,
	PUSHER_MESSAGE_EVENT: EVENT,
};
