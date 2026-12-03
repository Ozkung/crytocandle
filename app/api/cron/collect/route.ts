import { collectCandles } from '@/lib/collect';
import { checkCronAuth } from '@/lib/cron-auth';
import { getPrisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Run next to Supabase (ap-southeast-1) and outside the US, where Binance blocks requests.
export const preferredRegion = 'sin1';
export const maxDuration = 60;

/**
 * Collect the latest closed 15m candles for every USDT pair.
 * Requires `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: Request) {
  const denied = checkCronAuth(req);
  if (denied) return denied;

  const started = Date.now();
  try {
    const result = await collectCandles(getPrisma());
    return Response.json({ ok: true, ms: Date.now() - started, ...result });
  } catch (e) {
    console.error(e);
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
