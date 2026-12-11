import { writeFileSync } from 'node:fs';
import { cohort } from '../src/db';
const d = cohort(); writeFileSync('data/snapshot.json', JSON.stringify(d)); console.log('snapshot', d.length, 'pools');
