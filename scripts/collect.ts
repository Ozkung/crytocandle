import { collectCandles } from '../lib/collect';
import { createPrisma, loadEnv } from '../lib/prisma';

loadEnv();
const prisma = createPrisma();
const started = Date.now();

collectCandles(prisma)
  .then((r) => {
    console.log(
      `Fetched ${r.fetched} closed candles for ${r.symbols} symbols, stored ${r.inserted} new ` +
        `in ${((Date.now() - started) / 1000).toFixed(1)}s` +
        (r.failed.length ? ` (${r.failed.length} failed: ${r.failed.join(', ')})` : ''),
    );
    if (r.fetched === 0) process.exitCode = 1;
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
