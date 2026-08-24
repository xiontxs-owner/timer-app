import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Next.js no siempre inyecta env vars que solo usa @prisma/client (node_modules).
 * Hay que leer DATABASE_URL aquí, en código de la app, y pasársela al cliente.
 */
function getDatabaseUrl() {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    process.env.DIRECT_URL;

  if (!url?.trim()) {
    throw new Error(
      "DATABASE_URL no está definida. En Vercel: Settings → Environment Variables → DATABASE_URL y DIRECT_URL (Production + Preview)."
    );
  }

  return url.trim();
}

function createPrismaClient() {
  const url = getDatabaseUrl();

  return new PrismaClient({
    datasources: {
      db: { url },
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

// Singleton: reutiliza el cliente en el mismo isolate (dev HMR y lambdas calientes).
export const prisma = globalForPrisma.prisma ?? createPrismaClient();
globalForPrisma.prisma = prisma;
