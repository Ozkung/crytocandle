/** Returns an error response unless the request carries `Authorization: Bearer $CRON_SECRET`. */
export function checkCronAuth(req: Request): Response | null {
  // trim: values pasted into dashboards often pick up a trailing newline/space
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return Response.json({ error: 'CRON_SECRET is not configured on the server' }, { status: 500 });

  const header = req.headers.get('authorization');
  if (!header) return Response.json({ error: 'Missing Authorization header' }, { status: 401 });

  const token = header.replace(/^Bearer\s+/i, '').trim();
  if (token !== secret) {
    return Response.json({ error: 'CRON_SECRET does not match the server value' }, { status: 401 });
  }
  return null;
}

export const cronSecretConfigured = () => Boolean(process.env.CRON_SECRET?.trim());
