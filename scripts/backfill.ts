import { MAX_BACKFILL_DAYS, backfillCandles } from '../lib/collect';
import { createPrisma, loadEnv } from '../lib/prisma';

// Usage: npm run backfill -- [days]   (default 7)
loadEnv();
const days = Math.min(MAX_BACKFILL_DAYS, Math.max(1, Number(process.argv[2] ?? 7) || 7));
const prisma = createPrisma();

(async () => {
  let offset: number | null = 0;
  let inserted = 0;
  const failed: string[] = [];
  while (offset !== null) {
    const r = await backfillCandles(prisma, { days, offset, count: 40 });
    inserted += r.inserted;
    failed.push(...r.failed);
    console.log(`${r.offset + r.processed}/${r.total} symbols — stored ${r.inserted} new`);
    offset = r.nextOffset;
  }
  console.log(`Done: ${days} days, ${inserted} new candles` + (failed.length ? `, failed: ${failed.join(', ')}` : ''));
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
