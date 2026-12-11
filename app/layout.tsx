import './globals.css';
import Link from 'next/link';
import { loadCohort } from '../src/data';
export const metadata = { title: 'Graveyard', description: 'Backtest the launch, not the survivors. Solana launch-cohort risk engine on Coingecko data.' };
export const dynamic = 'force-dynamic';
export default function Root({ children }: { children: React.ReactNode }) {
  const { mode } = loadCohort();
  return (<html lang="en"><body>
    {mode === 'sample' && <div className="banner" role="status">SYNTHETIC SAMPLE DATA for demo mode. Not Coingecko data. Run ingest and snapshot for real results.</div>}
    <nav aria-label="Main"><b>GRAVEYARD</b><Link href="/">Report</Link><Link href="/lab">Strategy Lab</Link><Link href="/tree">Tree Stress</Link><Link href="/check">Pool Check</Link></nav>
    <main>{children}</main>
    <footer>Data: <a href="https://www.coingecko.com/en/api">CoinGecko API</a>. Paper simulation only, not financial advice. Look-ahead guard: <a href="https://github.com/HimanshuM685/Graveyard/blob/main/src/engine.test.ts">tests</a>.</footer>
  </body></html>);
}
