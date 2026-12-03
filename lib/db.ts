import postgres from 'postgres';

/** Load .env when running locally (CI passes real env vars instead). */
export function loadEnv() {
  try {
    process.loadEnvFile('.env');
  } catch {
    // no .env file — rely on the environment
  }
}

export function connect(urlVar: 'DATABASE_URL' | 'DIRECT_URL' = 'DATABASE_URL') {
  const url = process.env[urlVar];
  if (!url) throw new Error(`${urlVar} is not set`);
  // prepare:false is required for Supabase's transaction-mode pooler (pgbouncer)
  return postgres(url, { prepare: false, max: 1, onnotice: () => {} });
}
