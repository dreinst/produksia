import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/prisma-klien/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const ca = process.env.DB_SSL_CA?.replace(/\\n/g, "\n").trim();
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX ?? 10),
  ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
});

export const db = globalForPrisma.prisma ?? new PrismaClient({ adapter, transactionOptions: { maxWait: 15_000, timeout: 30_000 } });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
