import { describe, expect, it } from 'vitest';
import { runPool, signal, survivorshipToggle, breakEvenFriction } from './engine';
import { stressTree } from './tree';
import { wilson } from './stats';
import type { Candle, Pool, Rule } from './types';

const pool = (o: Partial<Pool> = {}): Pool => ({ id: 'p', address: 'a', dex: 'x', name: 'n', createdAt: 0, aliveToday: true, feePct: 0, ...o });
const rule: Rule = { delayMin: 2, minVolUsd: 0, minRunup: -1, maxRunup: Infinity, takeProfit: 0.5, stop: 0.3, timeStopMin: 60, sizeUsd: 100 };
const fr0 = { perSide: 0, participation: 1 };
const c = (min: number, o: number, h: number, l: number, cl: number, v = 1e9): Candle => ({ t: min * 60, o, h, l, c: cl, v });
const flat = (n: number, p = 1) => Array.from({ length: n }, (_, i) => c(i, p, p, p, p));

describe('no look-ahead', () => {
  it('signal ignores candles at/after entry: poisoning the future changes nothing', () => {
    const base = [...flat(2), ...flat(10, 1).map((x, i) => ({ ...x, t: (i + 2) * 60 }))];
    const poisoned = base.map((x) => (x.t >= 120 ? { ...x, o: 99, h: 99, c: 99, v: 1e12 } : x));
    const r = { ...rule, minVolUsd: 1e9 * 2, minRunup: 0 };
    const a = runPool(pool(), base, r, fr0), b = runPool(pool(), poisoned, r, fr0);
    expect(a === null).toBe(b === null);
  });
  it('signal sees only pre-entry candles', () => {
    expect(signal({ ...rule, minVolUsd: 3e9 }, flat(2))).toBe(false);
  });
});

describe('fills', () => {
  it('fills at next candle open, not signal-candle close', () => {
    const cs = [...flat(2, 1), c(2, 1.1, 1.1, 1.1, 1.1), c(3, 1.1, 1.1, 1.1, 1.1)];
    expect(runPool(pool(), cs, { ...rule, timeStopMin: 1 }, fr0)!.entryPrice).toBe(1.1);
  });
  it('stop wins when tp and stop both inside one candle', () => {
    const cs = [...flat(2), c(2, 1, 2, 0.5, 1), c(3, 1, 1, 1, 1)];
    expect(runPool(pool(), cs, rule, fr0)!.reason).toBe('stop');
  });
  it('tp exit realises +50% with zero cost', () => {
    const cs = [...flat(2), c(2, 1, 1.6, 0.9, 1.5)];
    expect(runPool(pool(), cs, rule, fr0)!.ret).toBeCloseTo(0.5, 6);
  });
  it('fees and friction reduce return on both sides', () => {
    const cs = [...flat(2), c(2, 1, 1.6, 0.9, 1.5)];
    const t = runPool(pool({ feePct: 1 }), cs, rule, { perSide: 0.01, participation: 1 })!;
    expect(t.ret).toBeCloseTo(0.98 * 0.98 * 1.5 - 1, 6);
  });
});

describe('dead pools trap you', () => {
  it('participation cap leaves remainder trapped when volume dies', () => {
    const cs = [...flat(2), c(2, 1, 1, 0.1, 0.1, 10), c(3, 0.1, 0.1, 0.1, 0.1, 0)];
    const t = runPool(pool(), cs, rule, { perSide: 0, participation: 0.1 })!;
    expect(t.trapped).toBe(true);
    expect(t.ret).toBeLessThan(-0.98);
  });
});

describe('survivorship toggle', () => {
  it('survivors-only beats the whole launch when losers die', () => {
    const win = [...flat(2), c(2, 1, 1.6, 1, 1.5)], lose = [...flat(2), c(2, 1, 1, 0.5, 0.5, 0)];
    const data = [{ pool: pool({ id: 'w' }), candles: win }, { pool: pool({ id: 'l', aliveToday: false }), candles: lose }];
    const r = survivorshipToggle(data, rule, fr0);
    expect(r.survivors.mean).toBeGreaterThan(r.all.mean);
    expect(r.all.n).toBe(2); expect(r.survivors.n).toBe(1);
  });
  it('break-even friction is 0 when rule loses at zero cost, positive when it wins', () => {
    const win = [{ pool: pool(), candles: [...flat(2), c(2, 1, 1.6, 1, 1.5)] }];
    expect(breakEvenFriction(win, rule, 1)).toBeGreaterThan(0.1);
    expect(breakEvenFriction([{ pool: pool(), candles: [...flat(2), c(2, 1, 1, 0.5, 0.5)] }], rule, 1)).toBe(0);
  });
});

describe('stats + tree', () => {
  it('wilson known value', () => {
    const w = wilson(50, 100);
    expect(w.lo).toBeCloseTo(0.4038, 3); expect(w.hi).toBeCloseTo(0.5962, 3);
  });
  it('losing parent liquidates when loan exceeds proceeds; no children without markup', () => {
    const mk = (entryT: number, ret: number, markupT?: number) => ({ poolId: 'x', entryT, exitT: entryT + 100, entryPrice: 1, ret, proceeds: 100 * (1 + ret), trapped: false, reason: 'time' as const, markupT, rule: '' });
    const ts = [mk(0, -0.9, 10), mk(20, 0), mk(30, 0), mk(40, 0)];
    const r = stressTree(ts, 100, { f: 0.6, ratePerDay: 0, nChildren: 2 });
    expect(r.trees).toBe(1); expect(r.liquidation.p).toBe(1);
    expect(stressTree([mk(0, -0.9), mk(20, 0)], 100, { f: 0.6, ratePerDay: 0, nChildren: 2 }).trees).toBe(0);
  });
});
