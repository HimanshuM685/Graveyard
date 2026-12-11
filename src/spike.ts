// 3-hour spike from the plan: does Solana + dead-pool history work on our key? Run: pnpm spike
import { cg } from './cg';
const now = Math.floor(Date.now() / 1000);
const ok = (n: string, pass: boolean, extra = '') => console.log(`${pass ? 'PASS' : 'FAIL'}  ${n} ${extra}`);

// 1. megafilter, Solana, pools created 30-60 days ago (hours back), low volume = dead candidates
const mf = await cg('/onchain/pools/megafilter', {
  networks: 'solana', pool_created_hour_min: 24 * 30, pool_created_hour_max: 24 * 60,
  h24_volume_usd_max: 100, sort: 'pool_created_at_desc', page: 1,
}).catch((e) => (console.log(String(e)), null));
const pools: any[] = mf?.data ?? [];
ok('megafilter lists old Solana pools', pools.length > 0, `n=${pools.length} sample=${JSON.stringify(pools[0]?.attributes ?? {}).slice(0, 300)}`);

// 2. OHLCV reaches back to launch for those dead pools
let reach = 0;
for (const p of pools.slice(0, 20)) {
  const addr = p.attributes?.address ?? p.id?.replace(/^solana_/, '');
  const created = Date.parse(p.attributes?.pool_created_at) / 1000;
  const r = await cg(`/onchain/networks/solana/pools/${addr}/ohlcv/minute`, { limit: 1000, before_timestamp: created + 16 * 3600 }).catch(() => null);
  const list: number[][] = r?.data?.attributes?.ohlcv_list ?? [];
  if (list.length && Math.min(...list.map((x) => x[0])) <= created + 3600) reach++;
}
ok('dead-pool OHLCV reaches launch', reach >= 10, `${reach}/20`);

// 3. trades, holders, liquidity events, wallet trades on a known pool
const a0 = pools[0]?.attributes?.address;
if (a0) {
  for (const [n, path] of [['trades', `/onchain/networks/solana/pools/${a0}/trades`], ['liquidity_events', `/onchain/networks/solana/pools/${a0}/liquidity_events`]] as const)
    ok(n, !!(await cg(path).catch(() => null)));
}
// 4. rate: 100 cheap calls, expect no failure
const t0 = Date.now(); let fails = 0;
await Promise.all(Array.from({ length: 100 }, () => cg('/onchain/networks/solana/new_pools').catch(() => fails++)));
ok('rate 100 calls', fails === 0, `${((Date.now() - t0) / 1000).toFixed(1)}s fails=${fails}`);
console.log('now', now);
