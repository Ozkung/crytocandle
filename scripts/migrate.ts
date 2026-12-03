import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { connect, loadEnv } from '../lib/db';

loadEnv();
const sql = connect('DIRECT_URL');
const dir = join(process.cwd(), 'supabase/migrations');

(async () => {
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    console.log(`Running ${file}`);
    await sql.unsafe(readFileSync(join(dir, file), 'utf8'));
  }
  console.log('Done');
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
