import Link from 'next/link';
import { report } from '../src/service';
import { Bar } from './ui';
const col: Record<string, string> = { alive: 'var(--acc)', faded: 'var(--warn)', collapsed: '#ff9f6b', dead: 'var(--bad)' };
export default function Page() {
  const r = report();
  return (<>
    <h1>Backtest the launch, not the survivors.</h1>
    <p className="mut">Every Solana pool launched in the window, dead ones included, outcome-labelled. Every rate shows n and a 95% Wilson interval.</p>
    <p><Link href="/demo"><button>Guided demo</button></Link></p>
    <div className="card"><h2>Launch outcomes ({r.n} pools)</h2>
      {r.outcomes.map((o) => <Bar key={o.outcome} label={o.outcome} w={o} color={col[o.outcome]} />)}
      <Bar label="still trading today" w={r.aliveToday} /></div>
    <div className="card"><h2>Dead within 72h, by DEX</h2>{r.dexes.map((d) => <Bar key={d.dex} label={d.dex} w={d.dead} color="var(--bad)" />)}</div>
    <p className="mut">Outcomes: dead = no volume 24-72h after launch; collapsed = close at T+6h below half the T+1h close; faded = day-3 volume under 10% of day 1.</p>
  </>);
}
