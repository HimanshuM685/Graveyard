import type { ZodType } from 'zod';
const hits = new Map<string, number[]>();
/** In-memory sliding window, 30 req/min/IP. Ceiling: per-instance only; use a shared store if scaled out. */
export function limited(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local', now = Date.now();
  const a = (hits.get(ip) ?? []).filter((t) => now - t < 60_000); a.push(now); hits.set(ip, a);
  if (hits.size > 5000) hits.clear();
  return a.length > 30;
}
export async function handle<T>(req: Request, schema: ZodType<T>, fn: (i: T) => unknown) {
  if (limited(req)) return Response.json({ error: 'rate limited' }, { status: 429 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: 'invalid input', issues: p.error.issues.slice(0, 5) }, { status: 400 });
  try { const r = fn(p.data); return r ? Response.json(r) : Response.json({ error: 'not found' }, { status: 404 }); }
  catch { return Response.json({ error: 'internal error' }, { status: 500 }); }
}
