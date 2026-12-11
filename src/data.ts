import { existsSync, readFileSync } from 'node:fs';
import type { PoolData } from './engine';
import { samplePools } from './sample';

const G = globalThis as unknown as { __cohort?: { mode: 'real' | 'sample'; data: PoolData[] } };
const SNAP = process.env.SNAPSHOT_PATH ?? 'data/snapshot.json';

/** Real snapshot if present, else the labelled synthetic sample. Cached per process. */
export function loadCohort() {
  return (G.__cohort ??= existsSync(SNAP)
    ? { mode: 'real' as const, data: JSON.parse(readFileSync(SNAP, 'utf8')) as PoolData[] }
    : { mode: 'sample' as const, data: samplePools() });
}
