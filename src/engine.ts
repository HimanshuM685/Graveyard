import type { Candle, Friction, Pool, Rule, Trade } from './types';
import { mean, quantile, wilson } from './stats';

/** Entry signal. Receives ONLY candles strictly before entry time; the look-ahead guard is structural. */
export function signal(rule: Rule, past: Candle[]): boolean {
  if (!past.length) return false;
  const vol = past.reduce((s, c) => s + c.v, 0);
  const runup = past[past.length - 1].c / past[0].o - 1;
  return vol >= rule.minVolUsd && runup >= rule.minRunup && runup <= rule.maxRunup;
}

/**
 * Replay one rule on one pool. Fills happen at the OPEN of the first candle at/after entry time (signal saw only earlier candles).
 * Within one candle, stop beats take-profit. Exits are capped at `participation` of each candle's USD volume; what we cannot sell
 * carries to later candles, and anything unsold when the data ends is worth 0 (trapped).
 */
export function runPool(pool: Pool, candles: Candle[], rule: Rule, fr: Friction): Trade | null {
  const entryT = pool.createdAt + rule.delayMin * 60;
  const i0 = candles.findIndex((c) => c.t >= entryT);
  if (i0 < 0) return null;
  if (!signal(rule, candles.slice(0, i0))) return null;
  const fee = pool.feePct / 100, buyCost = fr.perSide + fee;
  const px = candles[i0].o;
  if (!(px > 0)) return null;
  let units = (rule.sizeUsd * (1 - buyCost)) / px;
  const tp = px * (1 + rule.takeProfit), sl = px * (1 - rule.stop), tEnd = candles[i0].t + rule.timeStopMin * 60;
  const markup = rule.markup ?? 0.5;
  let proceeds = 0, trigger: Trade['reason'] | null = null, markupT: number | undefined, exitT = candles[i0].t;
  let fireT = 0, firePx = 0;

  for (let i = i0; i < candles.length && units > 1e-18; i++) {
    const c = candles[i];
    if (markupT === undefined && c.h >= px * (1 + markup)) markupT = c.t;
    if (!trigger) {
      if (c.l <= sl) { trigger = 'stop'; firePx = Math.min(c.o, sl); }
      else if (c.h >= tp) { trigger = 'tp'; firePx = Math.max(c.o, tp); }
      else if (c.t >= tEnd) { trigger = 'time'; firePx = c.o; }
      if (trigger) fireT = c.t;
    }
    if (trigger) {
      // first selling candle uses the trigger price; later candles sell at that candle's open (carry-over)
      const sellPx = c.t === fireT ? firePx : c.o;
      const capUnits = (fr.participation * c.v) / sellPx;
      const q = Math.min(units, capUnits);
      if (q > 0) { proceeds += q * sellPx * (1 - fr.perSide - fee); units -= q; exitT = c.t; }
    }
  }
  const trapped = units > 1e-18;
  return {
    poolId: pool.id, entryT: candles[i0].t, exitT, entryPrice: px,
    proceeds, ret: proceeds / rule.sizeUsd - 1, trapped,
    reason: trapped ? 'trapped' : (trigger ?? 'trapped'), markupT,
    rule: `delay=${rule.delayMin}m vol>=${rule.minVolUsd} runup[${rule.minRunup},${rule.maxRunup}] tp=${rule.takeProfit} sl=${rule.stop} time=${rule.timeStopMin}m`,
  };
}

export interface PoolData { pool: Pool; candles: Candle[] }
export function runCohort(data: PoolData[], rule: Rule, fr: Friction): Trade[] {
  const out: Trade[] = [];
  for (const d of [...data].sort((a, b) => a.pool.createdAt - b.pool.createdAt)) {
    const t = runPool(d.pool, d.candles, rule, fr);
    if (t) out.push(t);
  }
  return out;
}

export function summarize(trades: Trade[]) {
  const r = trades.map((t) => t.ret);
  return {
    n: trades.length, mean: mean(r), median: quantile(r, 0.5), p05: quantile(r, 0.05),
    win: wilson(r.filter((x) => x > 0).length, r.length),
    trapped: wilson(trades.filter((t) => t.trapped).length, trades.length),
  };
}

/** Same rule, same dates, two universes. Gap = survivorship premium (sign reported as measured). */
export function survivorshipToggle(data: PoolData[], rule: Rule, fr: Friction) {
  const all = summarize(runCohort(data, rule, fr));
  const survivors = summarize(runCohort(data.filter((d) => d.pool.aliveToday), rule, fr));
  return { all, survivors, premium: survivors.mean - all.mean };
}

/** Highest per-side cost at which mean return is still >= 0 (bisection; 0 if negative even at zero cost, 1 if never). */
export function breakEvenFriction(data: PoolData[], rule: Rule, participation: number): number {
  const f = (x: number) => summarize(runCohort(data, rule, { perSide: x, participation })).mean;
  if (!(f(0) >= 0)) return 0;
  if (f(0.5) >= 0) return 0.5;
  let lo = 0, hi = 0.5;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; f(m) >= 0 ? (lo = m) : (hi = m); }
  return lo;
}

/** Largest size (USD) whose share of trades losing more than maxLossUsd stays under `limit` (Wilson upper bound). */
export function maxSafeSize(data: PoolData[], rule: Rule, fr: Friction, maxLossUsd: number, limit: number, sizeCap = 1e6) {
  const bad = (size: number) => {
    const ts = runCohort(data, { ...rule, sizeUsd: size }, fr);
    return wilson(ts.filter((t) => -t.ret * size > maxLossUsd).length, ts.length);
  };
  if (bad(1).hi > limit) return 0; // even $1 fails (tiny n); report 0 rather than guess
  let lo = 1, hi = sizeCap;
  for (let i = 0; i < 40; i++) { const m = Math.sqrt(lo * hi); bad(m).hi <= limit ? (lo = m) : (hi = m); }
  return lo;
}
