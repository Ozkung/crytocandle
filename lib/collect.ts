import type { Sql } from 'postgres';
import { REST, fetchTickers } from './binance';

const INTERVAL = '15m';
// Re-fetch the last few candles each run so late or skipped runs leave no gaps
// (GitHub Actions schedules are often delayed). Upserts make this idempotent.
const LOOKBACK = 8;
const CONCURRENCY = 10;

export interface CandleRow {
  symbol: string;
  open_time: Date;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  quote_volume: string;
  trades: number;
}

async function fetchClosedCandles(symbol: string, now: number): Promise<CandleRow[]> {
  const res = await fetch(`${REST}/klines?symbol=${symbol}&interval=${INTERVAL}&limit=${LOOKBACK}`);
  if (!res.ok) throw new Error(`${symbol}: HTTP ${res.status}`);
  const data: Array<Array<string | number>> = await res.json();
  return data
    .filter((k) => +k[6] < now) // only candles that have closed
    .map((k) => ({
      symbol,
      open_time: new Date(+k[0]),
      open: String(k[1]),
      high: String(k[2]),
      low: String(k[3]),
      close: String(k[4]),
      volume: String(k[5]),
      quote_volume: String(k[7]),
      trades: +k[8],
    }));
}

/** Fetch recent closed 15m candles for every USDT pair and upsert them. */
export async function collectCandles(sql: Sql) {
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

  // insert in chunks to stay well under Postgres' parameter limit
  for (let i = 0; i < rows.length; i += 2000) {
    const chunk = rows.slice(i, i + 2000);
    await sql`
      insert into candles_15m ${sql(chunk)}
      on conflict (symbol, open_time) do update set
        open = excluded.open,
        high = excluded.high,
        low = excluded.low,
        close = excluded.close,
        volume = excluded.volume,
        quote_volume = excluded.quote_volume,
        trades = excluded.trades,
        collected_at = now()
    `;
  }

  return { symbols: symbols.length, rows: rows.length, failed };
}
