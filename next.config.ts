import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Evita que Next empaquete Prisma mal en las funciones serverless de Vercel.
  serverExternalPackages: ["@prisma/client", "prisma"],
};

export default nextConfig;
