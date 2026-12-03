// Binance public market-data endpoints (no API key needed)
export const REST = 'https://data-api.binance.vision/api/v3';
export const WS = 'wss://data-stream.binance.vision/stream?streams=';

export const QUOTE = 'USDT';
export const COINS = [
  'BTC', 'ETH', 'BNB', 'SOL', 'XRP', 'DOGE', 'ADA', 'TRX', 'AVAX', 'LINK',
  'DOT', 'TON', 'SHIB', 'LTC', 'BCH', 'NEAR', 'UNI', 'APT', 'SUI', 'PEPE',
];
export const SYMBOLS = COINS.map((c) => c + QUOTE);

export const INTERVALS = [
  { value: '1m', label: '1m' },
  { value: '5m', label: '5m' },
  { value: '15m', label: '15m' },
  { value: '1h', label: '1H' },
  { value: '4h', label: '4H' },
  { value: '1d', label: '1D' },
  { value: '1w', label: '1W' },
] as const;
export type Interval = (typeof INTERVALS)[number]['value'];

export interface Ticker {
  price: number;
  change: number;
  high: number;
  low: number;
  vol: number;
}

// [openTime, open, high, low, close, volume]
export type Kline = [number, number, number, number, number, number];

export async function fetchTickers(): Promise<Record<string, Ticker>> {
  const q = encodeURIComponent(JSON.stringify(SYMBOLS));
  const res = await fetch(`${REST}/ticker/24hr?symbols=${q}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: Array<Record<string, string>> = await res.json();
  const out: Record<string, Ticker> = {};
  for (const t of data) {
    out[t.symbol] = {
      price: +t.lastPrice,
      change: +t.priceChangePercent,
      high: +t.highPrice,
      low: +t.lowPrice,
      vol: +t.quoteVolume,
    };
  }
  return out;
}

export async function fetchKlines(symbol: string, interval: Interval): Promise<Kline[]> {
  const res = await fetch(`${REST}/klines?symbol=${symbol}&interval=${interval}&limit=500`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: Array<Array<string | number>> = await res.json();
  return data.map((k) => [+k[0], +k[1], +k[2], +k[3], +k[4], +k[5]]);
}
