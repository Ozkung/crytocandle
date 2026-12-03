'use client';

import { useMemo, useState } from 'react';
import { baseOf, type Ticker } from '@/lib/binance';
import { dir, fmtChg, fmtPrice } from '@/lib/format';

type SortKey = 'vol' | 'change' | 'name';
const SORTS: { key: SortKey; label: string }[] = [
  { key: 'vol', label: 'Volume' },
  { key: 'change', label: '% 24h' },
  { key: 'name', label: 'ชื่อ' },
];

interface Props {
  tickers: Record<string, Ticker>;
  selected: string;
  onSelect: (symbol: string) => void;
}

export default function CoinList({ tickers, selected, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('vol');
  const [desc, setDesc] = useState(true);

  const rows = useMemo(() => {
    const q = query.trim().toUpperCase();
    const list = Object.keys(tickers).filter((s) => !q || baseOf(s).includes(q));
    const sign = desc ? -1 : 1;
    list.sort((a, b) => {
      if (sort === 'name') return sign * a.localeCompare(b);
      return sign * (tickers[a][sort] - tickers[b][sort]);
    });
    return list;
  }, [tickers, query, sort, desc]);

  const toggleSort = (key: SortKey) => {
    if (key === sort) setDesc(!desc);
    else {
      setSort(key);
      setDesc(key !== 'name');
    }
  };

  return (
    <aside>
      <input
        className="search"
        type="search"
        placeholder={`ค้นหาเหรียญ… (${Object.keys(tickers).length} เหรียญ)`}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="sorts">
        {SORTS.map((s) => (
          <button
            key={s.key}
            className={s.key === sort ? 'active' : undefined}
            onClick={() => toggleSort(s.key)}
          >
            {s.label}
            {s.key === sort ? (desc ? ' ↓' : ' ↑') : ''}
          </button>
        ))}
      </div>
      <ul className="coin-list">
        {rows.map((sym) => {
          const t = tickers[sym];
          return (
            <li
              key={sym}
              className={sym === selected ? 'active' : undefined}
              onClick={() => onSelect(sym)}
            >
              <span className="sym">{baseOf(sym)}</span>
              <span>{fmtPrice(t.price)}</span>
              <span className={`chg ${dir(t.change)}`}>{fmtChg(t.change)}</span>
            </li>
          );
        })}
        {rows.length === 0 && <li className="empty">ไม่พบเหรียญ</li>}
      </ul>
    </aside>
  );
}
