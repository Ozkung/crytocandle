import { MAX_BACKFILL_DAYS, backfillCandles } from '@/lib/collect';
import { checkCronAuth } from '@/lib/cron-auth';
import { getPrisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const preferredRegion = 'sin1';
export const maxDuration = 60;

function intParam(url: URL, name: string, def: number, min: number, max: number) {
  const raw = url.searchParams.get(name);
  const n = raw === null ? def : Number.parseInt(raw, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
}

/**
 * Backfill history in batches: GET /api/cron/backfill?days=7&offset=0&count=40
 * Repeat with the returned `nextOffset` until it is null.
 * Requires `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: Request) {
  const denied = checkCronAuth(req);
  if (denied) return denied;

  const url = new URL(req.url);
  const params = {
    days: intParam(url, 'days', 7, 1, MAX_BACKFILL_DAYS),
    offset: intParam(url, 'offset', 0, 0, 100_000),
    count: intParam(url, 'count', 40, 1, 100),
  };

  const started = Date.now();
  try {
    const result = await backfillCandles(getPrisma(), params);
    return Response.json({ ok: true, ms: Date.now() - started, ...result });
  } catch (e) {
    console.error(e);
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
