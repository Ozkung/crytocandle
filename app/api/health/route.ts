import { REST } from '@/lib/binance';
import { cronSecretConfigured } from '@/lib/cron-auth';
import { getPrisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Same region as the collector, so the Binance check reflects what the collector sees.
export const preferredRegion = 'sin1';
export const maxDuration = 15;

const TIMEOUT_MS = 5000;
// Collection runs every 15 min but GitHub Actions schedules can lag ~20 min,
// so only flag data as stale once the newest closed candle is over an hour old.
const STALE_AFTER_MS = 60 * 60e3;
const CANDLE_MS = 15 * 60e3;

type CheckStatus = 'ok' | 'stale' | 'error';
interface Check {
  status: CheckStatus;
  ms: number;
  [key: string]: unknown;
}

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return Promise.race([
    p,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`timed out after ${TIMEOUT_MS}ms`)), TIMEOUT_MS),
    ),
  ]);
}

/** Short, public-safe error text: last line of the message, without hosts/ports. */
function publicError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  const line = msg.split('\n').map((l) => l.trim()).filter(Boolean).pop() ?? 'error';
  return line
    .replace(/^.*Message: /, '')
    .replace(/`/g, '')
    .replace(/\s+at\s+\S+:\d+/g, '')
    .slice(0, 200);
}

async function run(fn: () => Promise<{ status: CheckStatus } & Record<string, unknown>>): Promise<Check> {
  const started = Date.now();
  try {
    return { ...(await withTimeout(fn())), ms: Date.now() - started };
  } catch (e) {
    console.error('[health]', e);
    return { status: 'error', error: publicError(e), ms: Date.now() - started };
  }
}

async function checkDatabase() {
  await getPrisma().$queryRaw`SELECT 1`;
  return { status: 'ok' as const };
}

async function checkBinance() {
  const res = await fetch(`${REST}/ping`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { status: 'ok' as const };
}

async function checkCollector() {
  const prisma = getPrisma();
  const { _max } = await prisma.candle15m.aggregate({ _max: { openTime: true } });
  const latest = _max.openTime;
  if (!latest) return { status: 'stale' as const, latestCandle: null, note: 'no candles stored yet' };

  const ageMs = Date.now() - (latest.getTime() + CANDLE_MS); // since the candle closed
  const symbols = await prisma.candle15m.count({ where: { openTime: latest } });
  return {
    status: ageMs > STALE_AFTER_MS ? ('stale' as const) : ('ok' as const),
    latestCandle: latest.toISOString(),
    ageMinutes: Math.max(0, Math.round(ageMs / 60e3)),
    symbols,
  };
}

/**
 * Health check: database connectivity, Binance reachability and collector freshness.
 * 200 when everything is ok, 503 otherwise.
 */
export async function GET() {
  const [database, binance, collector] = await Promise.all([
    run(checkDatabase),
    run(checkBinance),
    run(checkCollector),
  ]);

  const checks = { database, binance, collector };
  const statuses = Object.values(checks).map((c) => c.status);
  const status = statuses.every((s) => s === 'ok')
    ? 'ok'
    : database.status === 'error'
      ? 'down'
      : 'degraded';

  return Response.json(
    { status, time: new Date().toISOString(), cronSecretConfigured: cronSecretConfigured(), checks },
    { status: status === 'ok' ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
