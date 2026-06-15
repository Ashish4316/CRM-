import { PrismaClient } from '@prisma/client';

/**
 * Prisma Client Singleton
 *
 * In development, hot-reloading can create multiple PrismaClient instances,
 * exhausting the database connection pool. We attach the client to the global
 * object to ensure a single instance across reloads.
 *
 * In production, a fresh instance is created on every container start.
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
