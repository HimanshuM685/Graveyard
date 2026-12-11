import type { Trade } from './types';
import { wilson } from './stats';

export interface TreeCfg { f: number; ratePerDay: number; nChildren: number }
export interface TreeResult { liquidated: boolean; treePnl: number; flatPnl: number; children: number }

/**
 * Parent opens with stake S. If it is marked up (markupT set), up to nChildren later launches are opened, funded by a loan f*S
 * split equally at interest ratePerDay. Children's proceeds scale with their stake. Liquidation: at the parent's exit its proceeds
 * cannot cover loan+interest, so a losing parent liquidates its children (they are valued at their own outcome, loan still owed).
 * Flat baseline = the parent alone with the same S. Honest limit: children are replayed from their realised trades, not re-sized.
 */
export function simulateTree(parent: Trade, later: Trade[], size: number, cfg: TreeCfg): TreeResult {
  const kids = parent.markupT === undefined ? [] : later.filter((t) => t.entryT > parent.markupT!).slice(0, cfg.nChildren);
  const loan = cfg.f * size, per = kids.length ? loan / kids.length : 0;
  const lastExit = Math.max(parent.exitT, ...kids.map((k) => k.exitT));
  const owed = loan * (1 + (cfg.ratePerDay * (lastExit - parent.entryT)) / 86400);
  const kidProceeds = kids.reduce((s, k) => s + per * (1 + k.ret), 0);
  const parentProceeds = parent.proceeds; // trades must be run at the same `size`
  const liquidated = kids.length > 0 && parentProceeds < owed;
  const treePnl = parentProceeds + kidProceeds - size - (kids.length ? owed : 0);
  return { liquidated, treePnl, flatPnl: parentProceeds - size, children: kids.length };
}

/** Run every marked-up parent against the launches after it; return liquidation rate (Wilson) and mean PnL vs flat. */
export function stressTree(trades: Trade[], size: number, cfg: TreeCfg) {
  const sorted = [...trades].sort((a, b) => a.entryT - b.entryT);
  const rs: TreeResult[] = [];
  sorted.forEach((p, i) => { if (p.markupT !== undefined) rs.push(simulateTree(p, sorted.slice(i + 1), size, cfg)); });
  const withKids = rs.filter((r) => r.children > 0);
  const m = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
  return {
    trees: withKids.length,
    liquidation: wilson(withKids.filter((r) => r.liquidated).length, withKids.length),
    meanTreePnl: m(withKids.map((r) => r.treePnl)), meanFlatPnl: m(withKids.map((r) => r.flatPnl)),
  };
}

/** Largest loan fraction f whose liquidation-rate Wilson upper bound stays <= limit. */
export function safeCeiling(trades: Trade[], size: number, base: Omit<TreeCfg, 'f'>, limit: number) {
  let best = 0;
  for (let f = 0.05; f <= 1.0001; f += 0.05) if (stressTree(trades, size, { ...base, f }).liquidation.hi <= limit) best = f;
  return best;
}
