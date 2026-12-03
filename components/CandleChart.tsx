'use client';

import { useEffect, useRef } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import { WS, fetchKlines, type Interval, type Kline } from '@/lib/binance';
import { precisionFor } from '@/lib/format';

const UP = '#26a69a';
const DOWN = '#ef5350';

const toCandle = (k: Kline) => ({
  time: (k[0] / 1000) as UTCTimestamp,
  open: k[1],
  high: k[2],
  low: k[3],
  close: k[4],
});
const toVol = (k: Kline) => ({
  time: (k[0] / 1000) as UTCTimestamp,
  value: k[5],
  color: k[4] >= k[1] ? 'rgba(38,166,154,0.4)' : 'rgba(239,83,80,0.4)',
});

export default function CandleChart({ symbol, interval }: { symbol: string; interval: Interval }) {
  const container = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeRef = useRef<ISeriesApi<'Histogram'> | null>(null);

  // create chart once
  useEffect(() => {
    if (!container.current) return;
    const chart = createChart(container.current, {
      layout: { background: { type: ColorType.Solid, color: '#0b0e14' }, textColor: '#d1d4dc' },
      grid: { vertLines: { color: '#1a1e2b' }, horzLines: { color: '#1a1e2b' } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: '#232838' },
      timeScale: { borderColor: '#232838', timeVisible: true, secondsVisible: false },
      autoSize: true,
    });
    candlesRef.current = chart.addSeries(CandlestickSeries, {
      upColor: UP, downColor: DOWN, borderUpColor: UP, borderDownColor: DOWN,
      wickUpColor: UP, wickDownColor: DOWN,
    });
    volumeRef.current = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: 'vol',
    });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
    chartRef.current = chart;
    return () => {
      chart.remove();
      chartRef.current = null;
    };
  }, []);

  // load history + subscribe to live candles whenever symbol/interval changes
  useEffect(() => {
    let cancelled = false;
    let ws: WebSocket | null = null;

    fetchKlines(symbol, interval)
      .then((data) => {
        if (cancelled || !candlesRef.current || !volumeRef.current) return;
        const precision = precisionFor(data.at(-1)?.[4] ?? 1);
        candlesRef.current.applyOptions({
          priceFormat: { type: 'price', precision, minMove: 1 / 10 ** precision },
        });
        candlesRef.current.setData(data.map(toCandle));
        volumeRef.current.setData(data.map(toVol));
        chartRef.current?.timeScale().fitContent();

        ws = new WebSocket(WS + `${symbol.toLowerCase()}@kline_${interval}`);
        ws.onmessage = (e) => {
          const k = JSON.parse(e.data).data.k;
          const row: Kline = [k.t, +k.o, +k.h, +k.l, +k.c, +k.v];
          candlesRef.current?.update(toCandle(row));
          volumeRef.current?.update(toVol(row));
        };
      })
      .catch((e) => console.error(e));

    return () => {
      cancelled = true;
      ws?.close();
    };
  }, [symbol, interval]);

  return <div ref={container} className="chart" />;
}
