const prisma = require("../libs/prisma");

class UserService {
  async listOthers(currentUserId) {
    return prisma.user.findMany({
      where: { id: { not: currentUserId } },
      select: { id: true, email: true, createdAt: true },
      orderBy: { email: "asc" },
    });
  }
}

module.exports = new UserService();
