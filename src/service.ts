import { z } from 'zod';
import { breakEvenFriction, maxSafeSize, runCohort, summarize, survivorshipToggle, type PoolData } from './engine';
import { loadCohort } from './data';
import { safeCeiling, stressTree } from './tree';
import { wilson } from './stats';
import type { Outcome, Rule } from './types';

const num = (a: number, b: number) => z.number().min(a).max(b);
export const RuleIn = z.object({
  delayMin: num(0, 600), minVolUsd: num(0, 1e7), minRunup: num(-1, 100), maxRunup: num(-1, 1000).nullable(),
  takeProfit: num(0.01, 100), stop: num(0.01, 1), timeStopMin: num(1, 1000), sizeUsd: num(1, 1e6),
});
export const FrIn = z.object({ perSide: num(0, 0.2), participation: num(0.005, 1) });
export const LabIn = z.object({ rule: RuleIn, fr: FrIn });
export const TreeIn = z.object({ rule: RuleIn, fr: FrIn, ratePerDay: num(0, 1), nChildren: z.number().int().min(1).max(10), limit: num(0.01, 0.5), f: num(0, 1) });
export const CheckIn = z.object({ poolId: z.string().min(1).max(100), maxLossUsd: num(1, 1e6), limit: num(0.01, 0.5), fr: FrIn });

const toRule = (r: z.infer<typeof RuleIn>): Rule => ({ ...r, maxRunup: r.maxRunup ?? Infinity });
const clean = (x: unknown) => JSON.parse(JSON.stringify(x, (_, v) => (typeof v === 'number' && !isFinite(v) ? null : v)));

export function report() {
  const { mode, data } = loadCohort();
  const ps = data.map((d) => d.pool), n = ps.length;
  const outcomes = (['alive', 'faded', 'collapsed', 'dead'] as Outcome[]).map((o) => ({ outcome: o, ...wilson(ps.filter((p) => p.outcome === o).length, n) }));
  const dexes = [...new Set(ps.map((p) => p.dex))].map((dex) => {
    const s = ps.filter((p) => p.dex === dex);
    return { dex, n: s.length, dead: wilson(s.filter((p) => p.outcome === 'dead').length, s.length) };
  });
  return { mode, n, aliveToday: wilson(ps.filter((p) => p.aliveToday).length, n), outcomes, dexes };
}

export function lab(i: z.infer<typeof LabIn>) {
  const { mode, data } = loadCohort(), rule = toRule(i.rule);
  const tg = survivorshipToggle(data, rule, i.fr);
  const trades = runCohort(data, rule, i.fr);
  const hist = Array.from({ length: 21 }, (_, k) => ({ lo: -1 + k * 0.2, n: 0 }));
  for (const t of trades) hist[Math.max(0, Math.min(20, Math.floor((t.ret + 1) / 0.2)))].n++;
  return clean({ mode, ...tg, breakEven: breakEvenFriction(data, rule, i.fr.participation), hist, log: trades.slice(0, 50).map((t) => ({ pool: t.poolId, ret: t.ret, reason: t.reason, trapped: t.trapped, rule: t.rule })), summary: summarize(trades) });
}

export function tree(i: z.infer<typeof TreeIn>) {
  const { mode, data } = loadCohort(), rule = { ...toRule(i.rule), markup: 0.5 };
  const trades = runCohort(data, rule, i.fr), base = { ratePerDay: i.ratePerDay, nChildren: i.nChildren };
  const curve = Array.from({ length: 20 }, (_, k) => { const f = (k + 1) / 20; const r = stressTree(trades, rule.sizeUsd, { ...base, f }); return { f, p: r.liquidation.p, lo: r.liquidation.lo, hi: r.liquidation.hi, n: r.liquidation.n }; });
  return clean({ mode, curve, atF: stressTree(trades, rule.sizeUsd, { ...base, f: i.f }), ceiling: safeCeiling(trades, rule.sizeUsd, base, i.limit), dikeFixed: 0.6 });
}

const feat = (d: PoolData) => {
  const early = d.candles.filter((c) => c.t < d.pool.createdAt + 3600);
  const vol = early.reduce((s, c) => s + c.v, 0);
  return { vol, volBucket: vol < 1000 ? '<$1k' : vol < 10000 ? '$1k-10k' : '>$10k', up: early.length > 1 && early[early.length - 1].c >= early[0].o };
};
export function poolCheck(i: z.infer<typeof CheckIn>) {
  const { mode, data } = loadCohort(), target = data.find((d) => d.pool.id === i.poolId || d.pool.address === i.poolId);
  if (!target) return null;
  const f = feat(target), key = (d: PoolData) => { const g = feat(d); return g.volBucket === f.volBucket && g.up === f.up; };
  const peers = data.filter((d) => d !== target && key(d));
  const rate = (o: Outcome) => wilson(peers.filter((d) => d.pool.outcome === o).length, peers.length);
  const rule: Rule = { delayMin: 5, minVolUsd: 0, minRunup: -1, maxRunup: Infinity, takeProfit: 1, stop: 0.3, timeStopMin: 240, sizeUsd: 100 };
  return clean({ mode, pool: target.pool, bucket: `${f.volBucket}, first hour ${f.up ? 'up' : 'down'}`, peers: peers.length, rates: { dead: rate('dead'), collapsed: rate('collapsed'), faded: rate('faded'), alive: rate('alive') }, safeSizeUsd: peers.length >= 30 ? maxSafeSize(peers, rule, i.fr, i.maxLossUsd, i.limit) : null });
}
export const poolIds = () => loadCohort().data.slice(0, 20).map((d) => d.pool.id);
