import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

/** Load .env when running locally (CI passes real env vars instead). */
export function loadEnv() {
  try {
    process.loadEnvFile('.env');
  } catch {
    // no .env file — rely on the environment
  }
}

export function createPrisma() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error('DATABASE_URL is not set');
  // `pgbouncer=true` is a Prisma-ORM hint, not a Postgres option; node-postgres
  // works with Supabase's transaction pooler as-is, so drop it.
  const url = new URL(raw);
  url.searchParams.delete('pgbouncer');
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });
}

// Reuse one client per serverless instance (and across dev hot-reloads).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export function getPrisma() {
  return (globalForPrisma.prisma ??= createPrisma());
}
