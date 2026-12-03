'use client';

import { useState } from 'react';
import { COINS, QUOTE, type Ticker } from '@/lib/binance';
import { dir, fmtChg, fmtPrice } from '@/lib/format';

interface Props {
  tickers: Record<string, Ticker>;
  selected: string;
  onSelect: (symbol: string) => void;
}

export default function CoinList({ tickers, selected, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const q = query.trim().toUpperCase();

  return (
    <aside>
      <input
        className="search"
        type="search"
        placeholder="ค้นหาเหรียญ…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="coin-list">
        {COINS.filter((c) => !q || c.includes(q)).map((c) => {
          const sym = c + QUOTE;
          const t = tickers[sym];
          return (
            <li
              key={sym}
              className={sym === selected ? 'active' : undefined}
              onClick={() => onSelect(sym)}
            >
              <span className="sym">{c}</span>
              <span>{t ? fmtPrice(t.price) : '—'}</span>
              <span className={`chg ${t ? dir(t.change) : ''}`}>{t ? fmtChg(t.change) : '—'}</span>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
