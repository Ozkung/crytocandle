'use client';

import { useEffect, useState } from 'react';
import CandleChart from '@/components/CandleChart';
import CoinList from '@/components/CoinList';
import { INTERVALS, QUOTE, type Interval } from '@/lib/binance';
import { dir, fmtChg, fmtPrice, fmtVol } from '@/lib/format';
import { useTickers } from '@/lib/useTickers';

export default function Home() {
  const { tickers, live, error } = useTickers();
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [interval, setTimeframe] = useState<Interval>('1h');
  const t = tickers[symbol];

  useEffect(() => {
    if (t) document.title = `${fmtPrice(t.price)} ${symbol} · CryptoCandle`;
  }, [t, symbol]);

  return (
    <>
      <header>
        <h1>🕯️ CryptoCandle</h1>
        <span className={`status ${live ? 'live' : ''}`}>
          {error ? `โหลดข้อมูลไม่สำเร็จ: ${error}` : live ? '● Live' : 'กำลังเชื่อมต่อ…'}
        </span>
      </header>

      <main>
        <CoinList tickers={tickers} selected={symbol} onSelect={setSymbol} />

        <section className="chart-panel">
          <div className="chart-head">
            <div>
              <h2>{symbol.replace(QUOTE, '/' + QUOTE)}</h2>
              <div className="price-row">
                <span className={`price ${t ? dir(t.change) : ''}`}>{t ? fmtPrice(t.price) : '—'}</span>
                <span className={`change ${t ? dir(t.change) : ''}`}>{t ? fmtChg(t.change) : '—'}</span>
              </div>
            </div>
            <div className="intervals">
              {INTERVALS.map((i) => (
                <button
                  key={i.value}
                  className={i.value === interval ? 'active' : undefined}
                  onClick={() => setTimeframe(i.value)}
                >
                  {i.label}
                </button>
              ))}
            </div>
          </div>

          <dl className="stats">
            <div><dt>สูงสุด 24h</dt><dd>{t ? fmtPrice(t.high) : '—'}</dd></div>
            <div><dt>ต่ำสุด 24h</dt><dd>{t ? fmtPrice(t.low) : '—'}</dd></div>
            <div><dt>Volume 24h (USDT)</dt><dd>{t ? fmtVol(t.vol) : '—'}</dd></div>
          </dl>

          <CandleChart symbol={symbol} interval={interval} />
        </section>
      </main>
    </>
  );
}
