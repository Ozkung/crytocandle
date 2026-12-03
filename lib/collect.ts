import type { Prisma, PrismaClient } from './generated/prisma/client';
import { REST, fetchTickers } from './binance';

const INTERVAL = '15m';
// Re-fetch the last few candles each run so late or skipped runs leave no gaps
// (GitHub Actions schedules are often delayed). Closed candles never change, so
// rows already stored are simply skipped.
const LOOKBACK = 8;
const CONCURRENCY = 10;

type CandleRow = Prisma.Candle15mCreateManyInput;

async function fetchClosedCandles(symbol: string, now: number): Promise<CandleRow[]> {
  const res = await fetch(`${REST}/klines?symbol=${symbol}&interval=${INTERVAL}&limit=${LOOKBACK}`);
  if (!res.ok) throw new Error(`${symbol}: HTTP ${res.status}`);
  const data: Array<Array<string | number>> = await res.json();
  return data
    .filter((k) => +k[6] < now) // only candles that have closed
    .map((k) => ({
      symbol,
      openTime: new Date(+k[0]),
      open: String(k[1]),
      high: String(k[2]),
      low: String(k[3]),
      close: String(k[4]),
      volume: String(k[5]),
      quoteVolume: String(k[7]),
      trades: +k[8],
    }));
}

/** Fetch recent closed 15m candles for every USDT pair and store the new ones. */
export async function collectCandles(prisma: PrismaClient) {
  const symbols = Object.keys(await fetchTickers());
  const now = Date.now();
  const rows: CandleRow[] = [];
  const failed: string[] = [];

  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < symbols.length) {
        const symbol = symbols[next++];
        try {
          rows.push(...(await fetchClosedCandles(symbol, now)));
        } catch (e) {
          failed.push(symbol);
          console.error(String(e));
        }
      }
    }),
  );

  let inserted = 0;
  for (let i = 0; i < rows.length; i += 2000) {
    const { count } = await prisma.candle15m.createMany({
      data: rows.slice(i, i + 2000),
      skipDuplicates: true,
    });
    inserted += count;
  }

  return { symbols: symbols.length, fetched: rows.length, inserted, failed };
}
