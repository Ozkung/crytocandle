import { collectCandles } from '@/lib/collect';
import { getPrisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Run next to Supabase (ap-southeast-1) and outside the US, where Binance blocks requests.
export const preferredRegion = 'sin1';
export const maxDuration = 60;

/**
 * Collect the latest closed 15m candles for every USDT pair.
 * Called by Vercel Cron, which sends `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json({ error: 'CRON_SECRET is not configured' }, { status: 500 });
  }
  if (req.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const started = Date.now();
  try {
    const result = await collectCandles(getPrisma());
    return Response.json({ ok: true, ms: Date.now() - started, ...result });
  } catch (e) {
    console.error(e);
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
