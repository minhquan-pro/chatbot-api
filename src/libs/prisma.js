const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is required");
}

const adapter = new PrismaMariaDb(url);
const prisma = new PrismaClient({ adapter });

module.exports = prisma;
