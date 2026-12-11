import type { Candle, Outcome } from './types';

const H = 3600;
const closeAt = (c: Candle[], t: number) => { let r: Candle | undefined; for (const x of c) if (x.t <= t) r = x; return r?.c; };
const vol = (c: Candle[], a: number, b: number) => c.filter((x) => x.t >= a && x.t < b).reduce((s, x) => s + x.v, 0);

/** Outcome from hourly candles, launch-anchored. dead > collapsed > faded > alive. Needs >= 72h of age. */
export function label(createdAt: number, hourly: Candle[]): Outcome {
  const T = createdAt;
  if (vol(hourly, T + 24 * H, T + 72 * H) === 0) return 'dead';
  const c1 = closeAt(hourly, T + 1 * H), c6 = closeAt(hourly, T + 6 * H);
  if (c1 && c6 && c6 < 0.5 * c1) return 'collapsed';
  if (vol(hourly, T + 48 * H, T + 72 * H) < 0.1 * vol(hourly, T, T + 24 * H)) return 'faded';
  return 'alive';
}
