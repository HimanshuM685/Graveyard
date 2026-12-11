'use client';
import { useState } from 'react';
export const pct = (x: number | null | undefined, d = 1) => (x == null || isNaN(x) ? 'n/a' : (x * 100).toFixed(d) + '%');
export const ci = (w: { p: number; lo: number; hi: number; n: number }) => `${pct(w.p)} [${pct(w.lo)}, ${pct(w.hi)}] n=${w.n}`;
export async function post<T = any>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error ?? r.statusText); return j;
}
export function Field({ label, value, onChange, step = 'any' }: { label: string; value: number; onChange: (n: number) => void; step?: string }) {
  return <label>{label}<input type="number" step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>;
}
export function useRun<T>(fn: () => Promise<T>) {
  const [out, setOut] = useState<T | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return { out, err, busy, run: async () => { setBusy(true); setErr(''); try { setOut(await fn()); } catch (e) { setErr((e as Error).message); } setBusy(false); } };
}
export function Bar({ label, w, color = 'var(--acc)' }: { label: string; w: { p: number; lo: number; hi: number; n: number }; color?: string }) {
  return <div style={{ margin: '8px 0' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{label}</span><span className="mut">{ci(w)}</span></div>
    <div style={{ position: 'relative', height: 10, background: 'var(--line)', borderRadius: 5 }} role="img" aria-label={`${label} ${ci(w)}`}>
      <div style={{ width: `${w.p * 100}%`, height: '100%', background: color, borderRadius: 5 }} />
      <div style={{ position: 'absolute', left: `${w.lo * 100}%`, width: `${(w.hi - w.lo) * 100}%`, top: 3, height: 4, background: 'var(--fg)', opacity: 0.5 }} /></div></div>;
}
export const DEFAULT_RULE = { delayMin: 5, minVolUsd: 1000, minRunup: 0, maxRunup: null as number | null, takeProfit: 1, stop: 0.3, timeStopMin: 240, sizeUsd: 100 };
export const DEFAULT_FR = { perSide: 0.01, participation: 0.1 };
export function RuleForm({ rule, setRule, fr, setFr }: any) {
  const R = (k: string, label: string, step?: string) => <Field label={label} step={step} value={rule[k] ?? 0} onChange={(n) => setRule({ ...rule, [k]: n })} />;
  return <div className="card"><div className="grid">
    {R('delayMin', 'Entry delay (min)')}{R('minVolUsd', 'Min launch volume ($)')}{R('minRunup', 'Min run-up (0.1 = +10%)', '0.05')}
    {R('takeProfit', 'Take-profit (1 = +100%)', '0.1')}{R('stop', 'Stop (0.3 = -30%)', '0.05')}{R('timeStopMin', 'Time stop (min)')}{R('sizeUsd', 'Size ($)')}
    <Field label="Friction per side (0.01 = 1%)" step="0.005" value={fr.perSide} onChange={(n) => setFr({ ...fr, perSide: n })} />
    <Field label="Exit participation cap" step="0.05" value={fr.participation} onChange={(n) => setFr({ ...fr, participation: n })} /></div></div>;
}
