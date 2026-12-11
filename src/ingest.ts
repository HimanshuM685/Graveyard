// Usage: pnpm ingest [daysBackMin=4] [daysBackMax=10] [maxPools=3000]
import { cg } from './cg';
import { hasCandles, putCandles, putPool, setOutcome } from './db';
import { label } from './label';
import type { Candle, Pool } from './types';

const [dMin = 4, dMax = 10, maxPools = 3000] = process.argv.slice(2).map(Number);
const FEE = Number(process.env.FEE_PCT ?? 0.25); // ASSUMPTION: flat pool fee, shown in the UI. Megafilter does not give per-pool fee.

const toCandles = (r: any): Candle[] =>
  ((r?.data?.attributes?.ohlcv_list ?? []) as number[][]).map(([t, o, h, l, c, v]) => ({ t, o, h, l, c, v })).sort((a, b) => a.t - b.t);

async function enumerate(): Promise<Pool[]> {
  const out = new Map<string, Pool>();
  // 6-hour creation slices so no slice exceeds the megafilter page depth
  for (let h = dMin * 24; h < dMax * 24 && out.size < maxPools; h += 6) {
    for (let page = 1; page <= 10; page++) {
      const r = await cg('/onchain/pools/megafilter', { networks: 'solana', pool_created_hour_min: h, pool_created_hour_max: h + 6, page, sort: 'pool_created_at_desc' }).catch(() => null);
      const d: any[] = r?.data ?? [];
      for (const x of d) {
        const a = x.attributes, address = a.address ?? String(x.id).replace(/^solana_/, '');
        out.set(address, {
          id: address, address, name: a.name ?? '', dex: x.relationships?.dex?.data?.id ?? 'unknown',
          createdAt: Math.floor(Date.parse(a.pool_created_at) / 1000),
          aliveToday: Number(a.volume_usd?.h24 ?? 0) > 0, feePct: FEE,
        });
      }
      if (d.length < 20) break;
    }
    console.log(`enumerated ${out.size} (slice ${h}h)`);
  }
  return [...out.values()].slice(0, maxPools);
}

const pools = await enumerate();
let i = 0;
for (const p of pools) {
  putPool(p);
  if (!hasCandles(p.id, 'minute')) {
    const base = `/onchain/networks/solana/pools/${p.address}/ohlcv`;
    const m = toCandles(await cg(`${base}/minute`, { limit: 1000, before_timestamp: p.createdAt + 1000 * 60, currency: 'usd' }).catch(() => null));
    const h = toCandles(await cg(`${base}/hour`, { limit: 100, before_timestamp: p.createdAt + 100 * 3600, currency: 'usd' }).catch(() => null));
    putCandles(p.id, 'minute', m); putCandles(p.id, 'hour', h);
    setOutcome(p.id, label(p.createdAt, h));
  }
  if (++i % 100 === 0) console.log(`ingested ${i}/${pools.length}`);
}
console.log('done', pools.length);
