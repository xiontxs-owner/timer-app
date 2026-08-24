import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getDatabaseUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    process.env.DIRECT_URL
  )?.trim();
}

function createPrismaClient() {
  const url = getDatabaseUrl();

  // En `next build` a menudo no hay DATABASE_URL. No fallar el compile:
  // Prisma exige un string en el constructor, así que usamos un placeholder
  // que nunca se consulta. En runtime (Vercel) sí se usa process.env.DATABASE_URL.
  return new PrismaClient({
    datasources: {
      db: {
        url:
          url ||
          "postgresql://postgres:postgres@127.0.0.1:5432/postgres",
      },
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

function getClient() {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

/** Singleton serverless: no se instancia hasta el primer uso (evita petar el build). */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
