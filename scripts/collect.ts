import { collectCandles } from '../lib/collect';
import { connect, loadEnv } from '../lib/db';

loadEnv();
const sql = connect('DATABASE_URL');
const started = Date.now();

collectCandles(sql)
  .then((r) => {
    console.log(
      `Upserted ${r.rows} candles for ${r.symbols} symbols in ${((Date.now() - started) / 1000).toFixed(1)}s` +
        (r.failed.length ? ` (${r.failed.length} failed: ${r.failed.join(', ')})` : ''),
    );
    if (r.rows === 0) process.exitCode = 1;
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
