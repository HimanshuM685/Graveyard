export interface Candle { t: number; o: number; h: number; l: number; c: number; v: number } // t = unix seconds, v = USD volume
export type Outcome = 'alive' | 'faded' | 'collapsed' | 'dead';
export interface Pool {
  id: string; address: string; dex: string; name: string;
  createdAt: number;        // unix seconds
  aliveToday: boolean;      // from the state at ingest time; the survivorship flag
  feePct: number;           // pool fee per side, percent
  outcome?: Outcome;
}
export interface Rule {
  delayMin: number;          // minutes after launch before we may enter
  minVolUsd: number;         // entry filter: USD volume traded in [launch, entry)
  minRunup: number;          // entry filter: close(last pre-entry candle)/first open - 1 >= this
  maxRunup: number;          // ... and <= this (use Infinity for none)
  takeProfit: number;        // +0.5 = exit at +50%
  stop: number;              // 0.3 = exit at -30%
  timeStopMin: number;       // exit after this many minutes in the trade
  sizeUsd: number;
  markup?: number;           // parent-markup level recorded for tree stress (default 0.5)
}
export interface Friction { perSide: number; participation: number } // perSide fraction; participation = max share of candle volume we may sell
export interface Trade {
  poolId: string; entryT: number; exitT: number; entryPrice: number;
  ret: number;               // proceeds/size - 1, after fees, friction, and trapped remainder valued at 0
  proceeds: number; trapped: boolean; reason: 'tp' | 'stop' | 'time' | 'trapped';
  markupT?: number;          // first time unrealised return >= rule.markup (highs, entry onward)
  rule: string;              // which rule fired, for the decision log
}
