import { DatabaseSync } from 'node:sqlite';
import type { Candle, Outcome, Pool } from './types';
import type { PoolData } from './engine';

export const db = new DatabaseSync(process.env.GRAVEYARD_DB ?? 'data/graveyard.db');
db.exec(`CREATE TABLE IF NOT EXISTS pools(id TEXT PRIMARY KEY, address TEXT, dex TEXT, name TEXT, created_at INT, alive_today INT, fee_pct REAL, outcome TEXT);
CREATE TABLE IF NOT EXISTS candles(pool_id TEXT, tf TEXT, json TEXT, PRIMARY KEY(pool_id, tf));`);

export const putPool = (p: Pool) =>
  db.prepare('INSERT OR REPLACE INTO pools(id,address,dex,name,created_at,alive_today,fee_pct,outcome) VALUES(?,?,?,?,?,?,?,?)')
    .run(p.id, p.address, p.dex, p.name, p.createdAt, p.aliveToday ? 1 : 0, p.feePct, p.outcome ?? null);
export const putCandles = (id: string, tf: string, c: Candle[]) =>
  db.prepare('INSERT OR REPLACE INTO candles(pool_id,tf,json) VALUES(?,?,?)').run(id, tf, JSON.stringify(c));
export const hasCandles = (id: string, tf: string) => !!db.prepare('SELECT 1 FROM candles WHERE pool_id=? AND tf=?').get(id, tf);
export const getCandles = (id: string, tf: string): Candle[] => {
  const r = db.prepare('SELECT json FROM candles WHERE pool_id=? AND tf=?').get(id, tf) as { json: string } | undefined;
  return r ? JSON.parse(r.json) : [];
};
export const setOutcome = (id: string, o: Outcome) => db.prepare('UPDATE pools SET outcome=? WHERE id=?').run(o, id);
export const allPools = (): Pool[] =>
  (db.prepare('SELECT * FROM pools').all() as any[]).map((r) => ({ id: r.id, address: r.address, dex: r.dex, name: r.name, createdAt: r.created_at, aliveToday: !!r.alive_today, feePct: r.fee_pct, outcome: r.outcome ?? undefined }));
/** Cohort for the engine: pools that have minute candles. */
export const cohort = (): PoolData[] => allPools().filter((p) => hasCandles(p.id, 'minute')).map((p) => ({ pool: p, candles: getCandles(p.id, 'minute') }));
