'use client';

import { useEffect, useState } from 'react';
import { QUOTE, WS, fetchTickers, type Ticker } from './binance';

interface MiniTicker {
  s: string; // symbol
  c: string; // close (last price)
  o: string; // open 24h ago
  h: string;
  l: string;
  q: string; // quote volume
}

/**
 * 24h tickers for every USDT pair: loaded once via REST, then kept live via
 * the all-market mini-ticker stream (one message per second with every changed pair).
 */
export function useTickers() {
  const [tickers, setTickers] = useState<Record<string, Ticker>>({});
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTickers()
      .then((t) => setTickers((prev) => ({ ...t, ...prev })))
      .catch((e) => setError(String(e.message ?? e)));

    let ws: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let closed = false;

    const connect = () => {
      ws = new WebSocket(WS + '!miniTicker@arr');
      ws.onopen = () => setLive(true);
      ws.onclose = () => {
        setLive(false);
        if (!closed) retry = setTimeout(connect, 3000);
      };
      ws.onmessage = (e) => {
        const batch: MiniTicker[] = JSON.parse(e.data).data;
        setTickers((prev) => {
          const next = { ...prev };
          for (const t of batch) {
            if (!t.s.endsWith(QUOTE) || +t.q <= 0) continue;
            const open = +t.o;
            next[t.s] = {
              price: +t.c,
              change: open ? ((+t.c - open) / open) * 100 : 0,
              high: +t.h,
              low: +t.l,
              vol: +t.q,
            };
          }
          return next;
        });
      };
    };
    connect();

    return () => {
      closed = true;
      clearTimeout(retry);
      ws?.close();
    };
  }, []);

  return { tickers, live, error };
}
