import type { Prisma, PrismaClient } from './generated/prisma/client';
import { REST, fetchTickers } from './binance';

const INTERVAL = '15m';
const CANDLE_MS = 15 * 60e3;
// Re-fetch the last few candles each run so late or skipped runs leave no gaps
// (GitHub Actions schedules are often delayed). Closed candles never change, so
// rows already stored are simply skipped.
const LOOKBACK = 8;
const CONCURRENCY = 10;
const MAX_KLINES = 1000; // Binance limit per request
const INSERT_CHUNK = 2000;

export const MAX_BACKFILL_DAYS = 30;

type CandleRow = Prisma.Candle15mCreateManyInput;
type RawKline = Array<string | number>;

function toRow(symbol: string, k: RawKline): CandleRow {
  return {
    symbol,
    openTime: new Date(+k[0]),
    open: String(k[1]),
    high: String(k[2]),
    low: String(k[3]),
    close: String(k[4]),
    volume: String(k[5]),
    quoteVolume: String(k[7]),
    trades: +k[8],
  };
}

async function fetchRawKlines(symbol: string, params: Record<string, string | number>): Promise<RawKline[]> {
  const qs = new URLSearchParams({ symbol, interval: INTERVAL, ...params } as Record<string, string>);
  const res = await fetch(`${REST}/klines?${qs}`);
  if (!res.ok) throw new Error(`${symbol}: HTTP ${res.status}`);
  return res.json();
}

/** The last few closed candles of a symbol. */
async function fetchRecent(symbol: string, now: number): Promise<CandleRow[]> {
  const data = await fetchRawKlines(symbol, { limit: LOOKBACK });
  return data.filter((k) => +k[6] < now).map((k) => toRow(symbol, k));
}

/** Every closed candle of a symbol from `since` until now (pages past Binance's 1000 limit). */
async function fetchSince(symbol: string, since: number, now: number): Promise<CandleRow[]> {
  const rows: CandleRow[] = [];
  let start = since;
  while (start < now) {
    const data = await fetchRawKlines(symbol, { startTime: start, limit: MAX_KLINES });
    for (const k of data) if (+k[6] < now) rows.push(toRow(symbol, k));
    if (data.length < MAX_KLINES) break;
    start = +data[data.length - 1][0] + CANDLE_MS;
  }
  return rows;
}

/** Run `fetchOne` for every symbol with limited concurrency, collecting rows and failures. */
async function fetchAll(symbols: string[], fetchOne: (symbol: string) => Promise<CandleRow[]>) {
  const rows: CandleRow[] = [];
  const failed: string[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < symbols.length) {
        const symbol = symbols[next++];
        try {
          rows.push(...(await fetchOne(symbol)));
        } catch (e) {
          failed.push(symbol);
          console.error(String(e));
        }
      }
    }),
  );
  return { rows, failed };
}

async function store(prisma: PrismaClient, rows: CandleRow[]) {
  let inserted = 0;
  for (let i = 0; i < rows.length; i += INSERT_CHUNK) {
    const { count } = await prisma.candle15m.createMany({
      data: rows.slice(i, i + INSERT_CHUNK),
      skipDuplicates: true,
    });
    inserted += count;
  }
  return inserted;
}

/** All actively traded USDT pairs, sorted so batch offsets are stable between calls. */
async function listSymbols() {
  return Object.keys(await fetchTickers()).sort();
}

/** Fetch recent closed 15m candles for every USDT pair and store the new ones. */
export async function collectCandles(prisma: PrismaClient) {
  const symbols = await listSymbols();
  const now = Date.now();
  const { rows, failed } = await fetchAll(symbols, (s) => fetchRecent(s, now));
  const inserted = await store(prisma, rows);
  return { symbols: symbols.length, fetched: rows.length, inserted, failed };
}

/**
 * Backfill `days` of history for a batch of symbols (`offset`..`offset+count`).
 * Call repeatedly with the returned `nextOffset` until it is null.
 */
export async function backfillCandles(
  prisma: PrismaClient,
  { days, offset, count }: { days: number; offset: number; count: number },
) {
  const all = await listSymbols();
  const symbols = all.slice(offset, offset + count);
  const now = Date.now();
  const since = now - days * 24 * 3600e3;
  const { rows, failed } = await fetchAll(symbols, (s) => fetchSince(s, since, now));
  const inserted = await store(prisma, rows);
  const end = offset + symbols.length;
  return {
    days,
    total: all.length,
    offset,
    processed: symbols.length,
    nextOffset: end < all.length ? end : null,
    fetched: rows.length,
    inserted,
    failed,
  };
}
