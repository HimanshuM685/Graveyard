import { readFileSync } from 'node:fs';
try { for (const l of readFileSync('.env', 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); } } catch {}

const BASE = process.env.CG_BASE ?? 'https://pro-api.coingecko.com/api/v3';
const HDR = process.env.CG_KEY_HEADER ?? 'x-cg-pro-api-key';
let last = 0; const GAP = 60_000 / 450; // stay under 500 req/min

export async function cg<T = any>(path: string, q: Record<string, string | number | undefined> = {}): Promise<T> {
  if (!process.env.CG_API_KEY) throw new Error('CG_API_KEY missing: claim the Analyst key, copy .env.example to .env');
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(q)) if (v !== undefined) url.searchParams.set(k, String(v));
  for (let a = 0; ; a++) {
    const wait = last + GAP - Date.now(); last = Date.now() + Math.max(0, wait);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const res = await fetch(url, { headers: { [HDR]: process.env.CG_API_KEY!, accept: 'application/json' } });
    if (res.status === 429 || res.status >= 500) {
      if (a > 6) throw new Error(`${res.status} ${path}`);
      await new Promise((r) => setTimeout(r, Math.min(30_000, 1000 * 2 ** a))); continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${path} ${(await res.text()).slice(0, 200)}`);
    return res.json() as Promise<T>;
  }
}
