'use client';
import { useState } from 'react';
import { DEFAULT_FR, DEFAULT_RULE, RuleForm, ci, pct, post, useRun, Field } from '../ui';
export default function Tree() {
  const [rule, setRule] = useState(DEFAULT_RULE), [fr, setFr] = useState(DEFAULT_FR);
  const [x, setX] = useState({ ratePerDay: 0.05, nChildren: 3, limit: 0.1, f: 0.6 });
  const { out, err, busy, run } = useRun(() => post('/api/tree', { rule, fr, ...x }));
  return (<><h1>Tree Stress Test</h1>
    <p className="mut">A marked-up parent funds child positions in later launches with a loan of fraction f of its stake. A parent that cannot repay at exit is liquidated. Dike fixes f at 60%; here the ceiling comes from the cohort. Our reading of Dike's rules, paper only.</p>
    <RuleForm {...{ rule, setRule, fr, setFr }} />
    <div className="card"><div className="grid">
      <Field label="Loan f" step="0.05" value={x.f} onChange={(f) => setX({ ...x, f })} /><Field label="Interest per day" step="0.01" value={x.ratePerDay} onChange={(ratePerDay) => setX({ ...x, ratePerDay })} />
      <Field label="Children per tree" value={x.nChildren} onChange={(nChildren) => setX({ ...x, nChildren })} /><Field label="Max liquidation risk" step="0.01" value={x.limit} onChange={(limit) => setX({ ...x, limit })} /></div></div>
    <button onClick={run} disabled={busy}>{busy ? 'Running…' : 'Stress test'}</button>
    {err && <p className="bad" role="alert">{err}</p>}
    {out && <>
      <div className="card"><div className="mut">Safe loan ceiling at {pct(x.limit, 0)} liquidation risk (Wilson upper bound)</div>
        <div className="big">{out.ceiling ? pct(out.ceiling, 0) : 'none found'}</div><div className="mut">Dike's fixed figure: 60%</div></div>
      <div className="card"><h2>At f={pct(x.f, 0)}</h2><p>{out.atF.trees} trees. Liquidation {out.atF.liquidation.n ? ci(out.atF.liquidation) : 'n/a (no trees)'}. Mean PnL tree {out.atF.meanTreePnl?.toFixed(2)} vs flat {out.atF.meanFlatPnl?.toFixed(2)} ($).</p></div>
      <div className="card"><h2>Liquidation vs loan fraction</h2>
        <svg viewBox="0 0 400 140" style={{ width: '100%' }} role="img" aria-label="liquidation probability by loan fraction">
          <line x1={240} x2={240} y1={0} y2={120} stroke="var(--warn)" strokeDasharray="4" />
          <polyline fill="none" stroke="var(--bad)" strokeWidth={2} points={out.curve.filter((c: any) => c.p != null).map((c: any) => `${c.f * 400},${120 - c.p * 120}`).join(' ')} />
          <polyline fill="none" stroke="var(--fg)" opacity={0.4} points={out.curve.filter((c: any) => c.hi != null).map((c: any) => `${c.f * 400},${120 - c.hi * 120}`).join(' ')} />
          <text x={244} y={12} fontSize={10} fill="var(--warn)">Dike 60%</text></svg>
        <div className="mut">Red = liquidation rate; grey = Wilson upper bound. x: f from 0 to 100%.</div></div></>}
  </>);
}
