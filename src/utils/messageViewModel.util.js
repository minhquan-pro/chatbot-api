/**
 * Shape dùng trực tiếp trên UI (MessageList): role theo người đang xem.
 * @param {{ id: string, content: string, senderId: string, createdAt: Date|string|number, sender?: { email?: string } }} message
 * @param {string} viewerUserId
 */
function toMessageViewModel(message, viewerUserId) {
	const createdAt =
		message.createdAt instanceof Date
			? message.createdAt.getTime()
			: new Date(message.createdAt).getTime();

	return {
		id: message.id,
		text: message.content,
		senderName: message.sender?.email ?? "Unknown",
		role: message.senderId === viewerUserId ? "user" : "assistant",
		createdAt,
	};
}

module.exports = { toMessageViewModel };
