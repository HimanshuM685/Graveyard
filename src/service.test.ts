import { expect, it } from 'vitest';
import { LabIn, lab, poolCheck, report } from './service';
const rule = { delayMin: 5, minVolUsd: 1000, minRunup: 0, maxRunup: null, takeProfit: 1, stop: 0.3, timeStopMin: 240, sizeUsd: 100 };
const fr = { perSide: 0.01, participation: 0.1 };
it('lab: whole launch is worse than survivors on the sample, and input is validated', () => {
  const r: any = lab(LabIn.parse({ rule, fr }));
  expect(r.survivors.mean).toBeGreaterThan(r.all.mean);
  expect(LabIn.safeParse({ rule: { ...rule, stop: 5 }, fr }).success).toBe(false);
});
it('report: outcome rates sum to 1', () => expect(report().outcomes.reduce((s, o) => s + o.p, 0)).toBeCloseTo(1, 6));
it('pool check: unknown pool -> null', () => expect(poolCheck({ poolId: 'nope', maxLossUsd: 50, limit: 0.1, fr })).toBeNull());
