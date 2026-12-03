// CryptoCandle — ดูราคาคริปโตแบบ real-time ด้วย Binance public API (ไม่ต้องใช้ API key)

const REST = 'https://data-api.binance.vision/api/v3';
const WS = 'wss://data-stream.binance.vision/stream?streams=';

const COINS = [
  'BTC', 'ETH', 'BNB', 'SOL', 'XRP', 'DOGE', 'ADA', 'TRX', 'AVAX', 'LINK',
  'DOT', 'TON', 'SHIB', 'LTC', 'BCH', 'NEAR', 'UNI', 'APT', 'SUI', 'PEPE',
];
const QUOTE = 'USDT';

const state = {
  symbol: 'BTCUSDT',
  interval: '1h',
  tickers: {},   // symbol -> { price, change, high, low, vol }
  klineWs: null,
};

const $ = (id) => document.getElementById(id);

// ---------- formatting ----------
function fmtPrice(p) {
  p = Number(p);
  if (p >= 1000) return p.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (p >= 1) return p.toLocaleString('en-US', { maximumFractionDigits: 4 });
  return p.toPrecision(4);
}
function fmtVol(v) {
  v = Number(v);
  if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(2) + 'K';
  return v.toFixed(2);
}
function fmtChg(c) {
  c = Number(c);
  return (c >= 0 ? '+' : '') + c.toFixed(2) + '%';
}
function precisionFor(p) {
  p = Number(p);
  if (p >= 1000) return 2;
  if (p >= 1) return 4;
  return Math.min(10, Math.max(4, -Math.floor(Math.log10(p)) + 3));
}

// ---------- chart ----------
const chart = LightweightCharts.createChart($('chart'), {
  layout: { background: { color: '#0b0e14' }, textColor: '#d1d4dc' },
  grid: { vertLines: { color: '#1a1e2b' }, horzLines: { color: '#1a1e2b' } },
  crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
  rightPriceScale: { borderColor: '#232838' },
  timeScale: { borderColor: '#232838', timeVisible: true, secondsVisible: false },
  autoSize: true,
});
const candles = chart.addCandlestickSeries({
  upColor: '#26a69a', downColor: '#ef5350',
  borderUpColor: '#26a69a', borderDownColor: '#ef5350',
  wickUpColor: '#26a69a', wickDownColor: '#ef5350',
});
const volume = chart.addHistogramSeries({
  priceFormat: { type: 'volume' },
  priceScaleId: 'vol',
});
chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });

function toCandle(k) {
  return { time: k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4] };
}
function toVol(k) {
  return {
    time: k[0] / 1000,
    value: +k[5],
    color: +k[4] >= +k[1] ? 'rgba(38,166,154,0.4)' : 'rgba(239,83,80,0.4)',
  };
}

async function loadChart() {
  const { symbol, interval } = state;
  const res = await fetch(`${REST}/klines?symbol=${symbol}&interval=${interval}&limit=500`);
  const data = await res.json();
  if (symbol !== state.symbol || interval !== state.interval) return; // user switched meanwhile

  const last = data.length ? +data[data.length - 1][4] : 1;
  const precision = precisionFor(last);
  candles.applyOptions({ priceFormat: { type: 'price', precision, minMove: 1 / 10 ** precision } });
  candles.setData(data.map(toCandle));
  volume.setData(data.map(toVol));
  chart.timeScale().fitContent();

  subscribeKlines();
}

function subscribeKlines() {
  if (state.klineWs) state.klineWs.close();
  const stream = `${state.symbol.toLowerCase()}@kline_${state.interval}`;
  const ws = new WebSocket(WS + stream);
  state.klineWs = ws;
  ws.onmessage = (e) => {
    const k = JSON.parse(e.data).data.k;
    const row = [k.t, k.o, k.h, k.l, k.c, k.v];
    candles.update(toCandle(row));
    volume.update(toVol(row));
  };
}

// ---------- header / stats ----------
function renderHeader() {
  const t = state.tickers[state.symbol];
  $('pair').textContent = state.symbol.replace(QUOTE, '/' + QUOTE);
  if (!t) return;
  $('price').textContent = fmtPrice(t.price);
  $('price').className = 'price ' + (t.change >= 0 ? 'up' : 'down');
  $('change').textContent = fmtChg(t.change);
  $('change').className = 'change ' + (t.change >= 0 ? 'up' : 'down');
  $('high').textContent = fmtPrice(t.high);
  $('low').textContent = fmtPrice(t.low);
  $('vol').textContent = fmtVol(t.vol);
  document.title = `${fmtPrice(t.price)} ${state.symbol} · CryptoCandle`;
}

// ---------- coin list ----------
function renderList() {
  const q = $('search').value.trim().toUpperCase();
  const ul = $('coin-list');
  ul.innerHTML = '';
  for (const c of COINS) {
    if (q && !c.includes(q)) continue;
    const sym = c + QUOTE;
    const t = state.tickers[sym];
    const li = document.createElement('li');
    li.dataset.sym = sym;
    if (sym === state.symbol) li.classList.add('active');
    const cls = t ? (t.change >= 0 ? 'up' : 'down') : '';
    li.innerHTML = `
      <span class="sym">${c}</span>
      <span class="px">${t ? fmtPrice(t.price) : '—'}</span>
      <span class="chg ${cls}">${t ? fmtChg(t.change) : '—'}</span>`;
    li.onclick = () => selectSymbol(sym);
    ul.appendChild(li);
  }
}

function updateListRow(sym) {
  const li = document.querySelector(`#coin-list li[data-sym="${sym}"]`);
  const t = state.tickers[sym];
  if (!li || !t) return;
  li.querySelector('.px').textContent = fmtPrice(t.price);
  const chg = li.querySelector('.chg');
  chg.textContent = fmtChg(t.change);
  chg.className = 'chg ' + (t.change >= 0 ? 'up' : 'down');
}

function selectSymbol(sym) {
  state.symbol = sym;
  renderList();
  renderHeader();
  loadChart();
}

// ---------- tickers ----------
function storeTicker(sym, price, change, high, low, vol) {
  state.tickers[sym] = { price: +price, change: +change, high: +high, low: +low, vol: +vol };
}

async function loadTickers() {
  const symbols = JSON.stringify(COINS.map((c) => c + QUOTE));
  const res = await fetch(`${REST}/ticker/24hr?symbols=${encodeURIComponent(symbols)}`);
  const data = await res.json();
  for (const t of data) {
    storeTicker(t.symbol, t.lastPrice, t.priceChangePercent, t.highPrice, t.lowPrice, t.quoteVolume);
  }
  renderList();
  renderHeader();
}

function subscribeTickers() {
  const streams = COINS.map((c) => (c + QUOTE).toLowerCase() + '@ticker').join('/');
  const ws = new WebSocket(WS + streams);
  ws.onopen = () => {
    $('status').textContent = '● Live';
    $('status').classList.add('live');
  };
  ws.onclose = () => {
    $('status').textContent = 'ขาดการเชื่อมต่อ — กำลังเชื่อมต่อใหม่…';
    $('status').classList.remove('live');
    setTimeout(subscribeTickers, 3000);
  };
  ws.onmessage = (e) => {
    const t = JSON.parse(e.data).data;
    storeTicker(t.s, t.c, t.P, t.h, t.l, t.q);
    updateListRow(t.s);
    if (t.s === state.symbol) renderHeader();
  };
}

// ---------- events ----------
$('search').addEventListener('input', renderList);
$('intervals').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  document.querySelectorAll('#intervals button').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  state.interval = btn.dataset.i;
  loadChart();
});

// ---------- init ----------
renderList();
loadTickers().catch((err) => {
  $('status').textContent = 'โหลดข้อมูลไม่สำเร็จ: ' + err.message;
});
loadChart().catch((err) => console.error(err));
subscribeTickers();
