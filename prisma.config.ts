import { defineConfig } from 'prisma/config';

try {
  process.loadEnvFile('.env');
} catch {
  // no .env file — rely on the environment (e.g. CI)
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Prisma CLI (migrations) uses the session-mode pooler; the app/collector
  // connects through DATABASE_URL (transaction pooler) in lib/prisma.ts.
  datasource: { url: process.env.DIRECT_URL },
});
