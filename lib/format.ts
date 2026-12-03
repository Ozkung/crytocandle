export function fmtPrice(p: number): string {
  if (p >= 1000) return p.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (p >= 1) return p.toLocaleString('en-US', { maximumFractionDigits: 4 });
  return p.toPrecision(4);
}

export function fmtVol(v: number): string {
  if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(2) + 'K';
  return v.toFixed(2);
}

export function fmtChg(c: number): string {
  return (c >= 0 ? '+' : '') + c.toFixed(2) + '%';
}

export function precisionFor(p: number): number {
  if (p >= 1000) return 2;
  if (p >= 1) return 4;
  return Math.min(10, Math.max(4, -Math.floor(Math.log10(p)) + 3));
}

export const dir = (c: number) => (c >= 0 ? 'up' : 'down');
