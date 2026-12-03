'use client';

import { useEffect, useState } from 'react';
import { SYMBOLS, WS, fetchTickers, type Ticker } from './binance';

/** 24h tickers for all coins, loaded once via REST then kept live via WebSocket. */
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
      const streams = SYMBOLS.map((s) => s.toLowerCase() + '@ticker').join('/');
      ws = new WebSocket(WS + streams);
      ws.onopen = () => setLive(true);
      ws.onclose = () => {
        setLive(false);
        if (!closed) retry = setTimeout(connect, 3000);
      };
      ws.onmessage = (e) => {
        const t = JSON.parse(e.data).data;
        setTickers((prev) => ({
          ...prev,
          [t.s]: { price: +t.c, change: +t.P, high: +t.h, low: +t.l, vol: +t.q },
        }));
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
