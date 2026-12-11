// Seeded SYNTHETIC cohort for demo mode only. Not Coingecko data; the UI says so everywhere it is used.
import type { PoolData } from './engine';
import type { Candle, Outcome } from './types';

function rng(seed: number) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const norm = (r: () => number) => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());

export function samplePools(n = 1200, seed = 7): PoolData[] {
  const r = rng(seed), t0 = 1_765_000_000, out: PoolData[] = [];
  for (let i = 0; i < n; i++) {
    const u = r();
    const kind: Outcome = u < 0.62 ? 'dead' : u < 0.78 ? 'collapsed' : u < 0.92 ? 'faded' : 'alive';
    const createdAt = t0 + Math.floor(r() * 6 * 86400);
    const life = kind === 'dead' ? 20 + r() * 200 : kind === 'collapsed' ? 300 : 1000; // minutes of real trading
    const drift = kind === 'alive' ? 0.0004 : kind === 'collapsed' ? -0.004 : -0.0008;
    const base = 1000 + r() ** 3 * 80000;
    let p = 1, candles: Candle[] = [];
    for (let m = 0; m < 1000; m++) {
      const o = p; p = Math.max(1e-6, p * Math.exp(drift + 0.02 * norm(r)));
      const vol = m > life ? 0 : base * Math.exp(-m / (life * 0.7 + 30)) * (0.3 + r());
      if (vol < 1) continue;
      candles.push({ t: createdAt + m * 60, o, h: Math.max(o, p) * (1 + 0.01 * r()), l: Math.min(o, p) * (1 - 0.01 * r()), c: p, v: vol });
    }
    out.push({ pool: { id: `s${i}`, address: `sample${i}`, name: `SAMPLE-${i}`, dex: ['pumpswap', 'raydium', 'meteora'][i % 3], createdAt, feePct: 0.25, aliveToday: kind === 'alive' || (kind === 'faded' && r() < 0.5), outcome: kind }, candles });
  }
  return out;
}
