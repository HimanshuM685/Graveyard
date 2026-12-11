'use client';
import { useState } from 'react';
import { DEFAULT_FR, DEFAULT_RULE, RuleForm, pct, post, ci, useRun } from '../ui';
export default function Lab() {
  const [rule, setRule] = useState(DEFAULT_RULE), [fr, setFr] = useState(DEFAULT_FR);
  const { out, err, busy, run } = useRun(() => post('/api/lab', { rule, fr }));
  const max = out ? Math.max(...out.hist.map((h: any) => h.n), 1) : 1;
  return (<><h1>Strategy Lab</h1>
    <p className="mut">Signals see only candles before entry. Fills at next candle open. Stop beats take-profit inside one candle. Exits capped at a share of candle volume; unsold remainder is trapped (worth 0).</p>
    <RuleForm {...{ rule, setRule, fr, setFr }} />
    <button onClick={run} disabled={busy}>{busy ? 'Running…' : 'Run Survivorship Toggle'}</button>
    {err && <p className="bad" role="alert">{err}</p>}
    {out && <>
      <div className="grid" aria-live="polite">
        <div className="card"><div className="mut">Survivors only</div><div className="big good">{pct(out.survivors.mean)}</div><div className="mut">mean return, n={out.survivors.n}</div></div>
        <div className="card"><div className="mut">Whole launch</div><div className={`big ${out.all.mean < 0 ? 'bad' : 'good'}`}>{pct(out.all.mean)}</div><div className="mut">mean return, n={out.all.n}</div></div>
        <div className="card"><div className="mut">Survivorship premium</div><div className="big">{pct(out.premium)}</div><div className="mut">the gap is the lie</div></div></div>
      <div className="card"><h2>Assumptions</h2>
        <p>Break-even friction: <b>{pct(out.breakEven)}</b> per side (pool fee assumed 0.25%, separate). Win rate {ci(out.summary.win)}. Trapped {ci(out.summary.trapped)}. Median {pct(out.summary.median)}, 5th pct {pct(out.summary.p05)}.</p></div>
      <div className="card"><h2>Return distribution</h2><svg viewBox="0 0 420 100" role="img" aria-label="return histogram" style={{ width: '100%' }}>
        {out.hist.map((h: any, i: number) => <rect key={i} x={i * 20} y={90 - (h.n / max) * 85} width={18} height={(h.n / max) * 85} fill={h.lo < 0 ? 'var(--bad)' : 'var(--acc)'} />)}</svg>
        <div className="mut">-100% to +300% (right edge clamps)</div></div>
      <div className="card"><h2>Decision log (first 50)</h2><table><thead><tr><th>pool</th><th>return</th><th>exit</th></tr></thead><tbody>
        {out.log.map((l: any, i: number) => <tr key={i}><td>{l.pool}</td><td>{pct(l.ret)}</td><td>{l.reason}</td></tr>)}</tbody></table></div></>}
  </>);
}
