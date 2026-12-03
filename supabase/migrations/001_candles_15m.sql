-- 15-minute OHLCV candles for every USDT pair, collected from Binance.
create table if not exists public.candles_15m (
  symbol        text        not null,
  open_time     timestamptz not null,
  open          numeric     not null,
  high          numeric     not null,
  low           numeric     not null,
  close         numeric     not null,
  volume        numeric     not null, -- base asset volume
  quote_volume  numeric     not null, -- USDT volume
  trades        integer     not null,
  collected_at  timestamptz not null default now(),
  primary key (symbol, open_time)
);

create index if not exists candles_15m_open_time_idx on public.candles_15m (open_time desc);

-- Not exposed through the Supabase REST API until you add policies.
-- The collector connects as the postgres role, which bypasses RLS.
alter table public.candles_15m enable row level security;
