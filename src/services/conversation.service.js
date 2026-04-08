const prisma = require("../libs/prisma");
const AppError = require("../utils/appError");
const { toMessageViewModel } = require("../utils/messageViewModel.util");
const { broadcastNewMessage } = require("../utils/pusherBroadcast.util");

function assertContent(content) {
	if (typeof content !== "string" || !content.trim()) {
		throw new AppError("content is required", 400);
	}
	return content.trim();
}

class ConversationService {
	async findDmBetween(userId, peerUserId) {
		return prisma.conversation.findFirst({
			where: {
				type: "dm",
				AND: [{ members: { some: { userId } } }, { members: { some: { userId: peerUserId } } }],
			},
			include: {
				members: {
					include: { user: { select: { id: true, email: true } } },
				},
				_count: { select: { members: true } },
			},
		});
	}

	/** DM with exactly two members (peer pair). */
	async getDmIfValidPair(userId, peerUserId) {
		const conv = await this.findDmBetween(userId, peerUserId);
		if (!conv || conv._count.members !== 2) {
			return null;
		}
		return conv;
	}

	async assertPeer(userId, peerUserId) {
		if (peerUserId === userId) {
			throw new AppError("Invalid peer user", 400);
		}
		const peer = await prisma.user.findUnique({
			where: { id: peerUserId },
			select: { id: true },
		});
		if (!peer) {
			throw new AppError("User not found", 404);
		}
	}

	async getDmForUser(userId, peerUserId) {
		await this.assertPeer(userId, peerUserId);
		const conv = await this.getDmIfValidPair(userId, peerUserId);
		if (!conv) {
			throw new AppError("Conversation not found", 404);
		}
		const { _count, ...rest } = conv;
		return rest;
	}

	async listForUser(userId) {
		const rows = await prisma.conversationUser.findMany({
			where: { userId },
			include: {
				conversation: {
					include: {
						members: {
							include: { user: { select: { id: true, email: true } } },
						},
						messages: {
							orderBy: { createdAt: "desc" },
							take: 1,
							select: {
								id: true,
								content: true,
								createdAt: true,
								senderId: true,
							},
						},
					},
				},
			},
			orderBy: { conversation: { updatedAt: "desc" } },
		});

		return rows.map((r) => {
			const c = r.conversation;
			const peer =
				c.type === "dm" ? (c.members.map((m) => m.user).find((u) => u.id !== userId) ?? null) : null;
			const lastMessage = c.messages[0] ?? null;
			return {
				id: c.id,
				type: c.type,
				peer,
				lastMessage,
				updatedAt: c.updatedAt,
			};
		});
	}

	async assertMember(userId, conversationId) {
		const m = await prisma.conversationUser.findUnique({
			where: {
				conversationId_userId: { conversationId, userId },
			},
		});
		if (!m) {
			throw new AppError("Conversation not found", 404);
		}
	}

	async sendDmMessage(userId, peerUserId, rawContent) {
		const content = assertContent(rawContent);
		await this.assertPeer(userId, peerUserId);

		const existing = await this.getDmIfValidPair(userId, peerUserId);

		const msgInclude = {
			include: {
				sender: { select: { id: true, email: true } },
			},
		};

		if (existing) {
			const msg = await prisma.message.create({
				data: {
					conversationId: existing.id,
					senderId: userId,
					content,
				},
				...msgInclude,
			});

			await prisma.conversation.update({
				where: { id: existing.id },
				data: { updatedAt: new Date() },
			});
			await broadcastNewMessage(existing.id, msg);
			return {
				conversationId: existing.id,
				message: toMessageViewModel(msg, userId),
			};
		}

		const result = await prisma.$transaction(async (tx) => {
			const conv = await tx.conversation.create({
				data: {
					type: "dm",
					members: {
						create: [{ userId }, { userId: peerUserId }],
					},
				},
			});
			const msg = await tx.message.create({
				data: {
					conversationId: conv.id,
					senderId: userId,
					content,
				},
				...msgInclude,
			});
			return { conversationId: conv.id, message: msg };
		});
		await broadcastNewMessage(result.conversationId, result.message);
		return {
			conversationId: result.conversationId,
			message: toMessageViewModel(result.message, userId),
		};
	}

	async sendConversationMessage(userId, conversationId, rawContent) {
		const content = assertContent(rawContent);
		await this.assertMember(userId, conversationId);
		const msg = await prisma.message.create({
			data: {
				conversationId,
				senderId: userId,
				content,
			},
			include: {
				sender: { select: { id: true, email: true } },
			},
		});

		await prisma.conversation.update({
			where: { id: conversationId },
			data: { updatedAt: new Date() },
		});
		await broadcastNewMessage(conversationId, msg);
		return toMessageViewModel(msg, userId);
	}

	async listMessages(userId, conversationId, { before, limit = 20 } = {}) {
		await this.assertMember(userId, conversationId);
		const take = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

		const where = { conversationId };
		if (before) {
			const cursor = await prisma.message.findFirst({
				where: { id: before, conversationId },
			});
			if (cursor) {
				where.createdAt = { lt: cursor.createdAt };
			}
		}

		const messages = await prisma.message.findMany({
			where,
			orderBy: { createdAt: "desc" },
			take,
			select: {
				id: true,
				content: true,
				createdAt: true,
				senderId: true,
				sender: { select: { id: true, email: true } },
			},
		});

		return messages.reverse().map((m) => toMessageViewModel(m, userId));
	}
}

module.exports = new ConversationService();
