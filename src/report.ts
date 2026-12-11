// pnpm report: funnel, survivorship toggle, break-even friction, tree ceiling on the ingested cohort.
import { cohort, allPools } from './db';
import { breakEvenFriction, runCohort, survivorshipToggle } from './engine';
import { safeCeiling, stressTree } from './tree';
import { wilson } from './stats';
import type { Rule } from './types';

const pct = (x: number) => (x * 100).toFixed(1) + '%';
const ci = (w: ReturnType<typeof wilson>) => `${pct(w.p)} [${pct(w.lo)}, ${pct(w.hi)}] n=${w.n}`;

const pools = allPools().filter((p) => p.outcome);
console.log(`== Graveyard Report: ${pools.length} labelled pools`);
for (const o of ['alive', 'faded', 'collapsed', 'dead'] as const) console.log(o.padEnd(10), ci(wilson(pools.filter((p) => p.outcome === o).length, pools.length)));
console.log('alive today'.padEnd(10), ci(wilson(pools.filter((p) => p.aliveToday).length, pools.length)));

const data = cohort();
const rule: Rule = { delayMin: 5, minVolUsd: 1000, minRunup: 0, maxRunup: Infinity, takeProfit: 1, stop: 0.3, timeStopMin: 240, sizeUsd: 100 };
const fr = { perSide: 0.01, participation: 0.1 };
const tg = survivorshipToggle(data, rule, fr);
console.log('\n== Survivorship Toggle (same rule, same dates)');
console.log('survivors only mean ret', pct(tg.survivors.mean), 'n', tg.survivors.n);
console.log('whole launch   mean ret', pct(tg.all.mean), 'n', tg.all.n, ' trapped', ci(tg.all.trapped));
console.log('premium (survivors - all)', pct(tg.premium));
console.log('break-even friction/side', pct(breakEvenFriction(data, rule, fr.participation)), '(pool fee assumed per ingest FEE_PCT)');

const trades = runCohort(data, { ...rule, markup: 0.5 }, fr);
const base = { ratePerDay: 0.05, nChildren: 3 };
console.log('\n== Tree Stress Test (Dike fixes loan at 60%)');
console.log('f=0.6', JSON.stringify(stressTree(trades, 100, { ...base, f: 0.6 })));
console.log('safe ceiling f at <=10% liquidation (Wilson upper):', pct(safeCeiling(trades, 100, base, 0.1)));
