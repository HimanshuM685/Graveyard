'use client';
import { useState } from 'react';
import { DEFAULT_FR, Bar, Field, post, useRun } from '../ui';
export default function Check() {
  const [poolId, setPool] = useState('s0'), [maxLossUsd, setLoss] = useState(50), [limit, setLimit] = useState(0.1);
  const { out, err, busy, run } = useRun(() => post('/api/check', { poolId, maxLossUsd, limit, fr: DEFAULT_FR }));
  return (<><h1>Pool Check and Sizer</h1>
    <p className="mut">Buckets a pool by launch-time features only (first-hour volume and direction), then shows what happened to its peers and the largest size that keeps the chance of a loss above your limit under your risk cap.</p>
    <div className="card"><div className="grid"><label>Pool id or address<input value={poolId} onChange={(e) => setPool(e.target.value)} /></label>
      <Field label="Max tolerable loss ($)" value={maxLossUsd} onChange={setLoss} /><Field label="Max chance of exceeding it" step="0.01" value={limit} onChange={setLimit} /></div></div>
    <button onClick={run} disabled={busy}>{busy ? 'Checking…' : 'Check pool'}</button>
    {err && <p className="bad" role="alert">{err}</p>}
    {out && <div className="card"><h2>{out.pool.name} · bucket {out.bucket} · {out.peers} peers</h2>
      {Object.entries(out.rates).map(([k, w]: any) => <Bar key={k} label={k} w={w} color={k === 'dead' ? 'var(--bad)' : 'var(--acc)'} />)}
      <p className="big">{out.safeSizeUsd == null ? 'Too few peers to size' : `$${out.safeSizeUsd.toFixed(0)}`}</p><div className="mut">largest safe size under the default rule (TP +100%, stop -30%, 4h)</div></div>}
  </>);
}
