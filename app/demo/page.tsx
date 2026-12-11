'use client';
import { useState } from 'react';
import { DEFAULT_FR, DEFAULT_RULE, pct, post } from '../ui';
const STEPS = [
  'Most launches stop trading fast. Almost every Solana backtest ignores them.',
  'Same rule, same dates. Run it on survivors only, then on the whole launch.',
  'We do not invent slippage: break-even friction is shown next to the pool fee.',
  'Dike fixes the loan at 60%. The cohort computes the safe ceiling instead.',
];
export default function Demo() {
  const [i, setI] = useState(0), [lab, setLab] = useState<any>(null), [tr, setTr] = useState<any>(null), [err, setErr] = useState('');
  async function go(n: number) {
    setI(n); setErr('');
    try {
      if (n === 1 && !lab) setLab(await post('/api/lab', { rule: DEFAULT_RULE, fr: DEFAULT_FR }));
      if (n === 3 && !tr) setTr(await post('/api/tree', { rule: DEFAULT_RULE, fr: DEFAULT_FR, ratePerDay: 0.05, nChildren: 3, limit: 0.1, f: 0.6 }));
    } catch (e) { setErr((e as Error).message); }
  }
  return (<><h1>Guided demo</h1><div className="card" aria-live="polite"><div className="mut">Step {i + 1} of {STEPS.length}</div><p style={{ fontSize: 20 }}>{STEPS[i]}</p>
    {i >= 1 && lab && <p>Survivors <b className="good">{pct(lab.survivors.mean)}</b> vs whole launch <b className="bad">{pct(lab.all.mean)}</b>. Gap {pct(lab.premium)}.{i >= 2 && <> Break-even friction {pct(lab.breakEven)} per side.</>}</p>}
    {i === 3 && tr && <p>Cohort ceiling at 10% liquidation risk: <b>{tr.ceiling ? pct(tr.ceiling, 0) : 'none'}</b> vs Dike 60%.</p>}
    {err && <p className="bad" role="alert">{err}</p>}
    <button disabled={i === 0} onClick={() => go(i - 1)}>Back</button>{' '}<button disabled={i === STEPS.length - 1} onClick={() => go(i + 1)}>Next</button></div></>);
}
